// Función de Supabase (Edge Function) "recordatorios".
// La llama todos los días la tarea programada (pg_cron) con el encabezado x-secreto.
// Busca lo que le toca mañana a cada cuenta (recordatorios_manana) y manda una notificación
// a cada teléfono que la activó. El cifrado de Web Push está hecho con WebCrypto, sin librerías.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

// Dirección de la app: los servicios de notificaciones la usan para saber quién manda los avisos


// ===================== Web Push (RFC 8291 + VAPID) =====================
// INICIO-WEBPUSH
const te = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const desdeB64u = (s: string) => {
  const t = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const unir = (...partes: Uint8Array[]) => {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) {
    out.set(p, i);
    i += p.length;
  }
  return out;
};
async function hkdf(sal: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, bytes * 8));
}

// Llaves VAPID nuevas: la pública en formato "raw" (65 bytes) y la privada como JWK
export async function crearLlaves() {
  const par = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publica = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const privada = await crypto.subtle.exportKey("jwk", par.privateKey);
  return { publica: b64u(publica), privada: JSON.stringify(privada) };
}

// Firma del servidor (JWT ES256) para el servicio de notificaciones del teléfono
async function firmaVapid(endpoint: string, publica: string, privadaJwk: string, sujeto: string) {
  const llave = await crypto.subtle.importKey("jwk", JSON.parse(privadaJwk), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const cuerpo = b64u(
    te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: sujeto }))
  );
  const firma = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, te.encode(`${cab}.${cuerpo}`)));
  return `vapid t=${cab}.${cuerpo}.${b64u(firma)}, k=${publica}`;
}

// Cifra el mensaje para un teléfono (aes128gcm)
export async function cifrar(mensaje: string, p256dh: string, auth: string) {
  const uaPublica = desdeB64u(p256dh);
  const secreto = desdeB64u(auth);
  const efimera = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublica = new Uint8Array(await crypto.subtle.exportKey("raw", efimera.publicKey));
  const uaLlave = await crypto.subtle.importKey("raw", uaPublica, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaLlave }, efimera.privateKey, 256));
  const ikm = await hkdf(secreto, compartido, unir(te.encode("WebPush: info\0"), uaPublica, asPublica), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sal, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const llave = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, llave, unir(te.encode(mensaje), new Uint8Array([2])))
  );
  const rs = new Uint8Array([0, 0, 0x10, 0]); // tamaño de registro 4096
  return unir(sal, rs, new Uint8Array([asPublica.length]), asPublica, cifrado);
}

export async function enviar(
  sus: { endpoint: string; p256dh: string; auth: string },
  mensaje: string,
  llaves: { publica: string; privada: string },
  sujeto: string
) {
  const cuerpo = await cifrar(mensaje, sus.p256dh, sus.auth);
  return fetch(sus.endpoint, {
    method: "POST",
    headers: {
      Authorization: await firmaVapid(sus.endpoint, llaves.publica, llaves.privada, sujeto),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(20 * 3600),
      Urgency: "normal",
    },
    body: cuerpo,
  });
}
// FIN-WEBPUSH

// ===================== Función =====================
Deno.serve(async (req) => {
  const url = Deno.env.get("SUPABASE_URL")!;
  const llaveServicio = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const sujeto = Deno.env.get("VAPID_SUBJECT");
  if (!sujeto || !(sujeto.startsWith("mailto:") || sujeto.startsWith("https://"))) {
    return new Response("Configura VAPID_SUBJECT como mailto: o URL HTTPS de contacto", { status: 500 });
  }
  const db = createClient(url, llaveServicio, { auth: { persistSession: false } });

  const { data: cfg, error } = await db.from("notif_config").select("vapid_publica, vapid_privada, secreto_cron").eq("id", 1).maybeSingle();
  if (error || !cfg) return new Response("Falta correr el SQL de las notificaciones", { status: 500 });
  if (!cfg.secreto_cron || req.headers.get("x-secreto") !== cfg.secreto_cron) return new Response("No autorizado", { status: 401 });

  // La primera vez se crean las llaves
  let llaves = { publica: cfg.vapid_publica as string, privada: cfg.vapid_privada as string };
  if (!llaves.publica || !llaves.privada) {
    llaves = await crearLlaves();
    await db.from("notif_config").update({ vapid_publica: llaves.publica, vapid_privada: llaves.privada }).eq("id", 1);
  }

  const { data: avisos, error: e2 } = await db.rpc("recordatorios_manana");
  if (e2) return new Response("Error al calcular: " + e2.message, { status: 500 });
  const lista = (avisos ?? []) as { user_id: string; fecha: string; cuerpo: string }[];
  if (!lista.length) return Response.json({ avisos: 0 });

  // no repetir lo que ya se mandó hoy
  const { data: ya } = await db.from("notif_enviadas").select("user_id").eq("fecha", lista[0].fecha).in("user_id", lista.map((a) => a.user_id));
  const yaSet = new Set((ya ?? []).map((x: { user_id: string }) => x.user_id));
  const pendientes = lista.filter((a) => !yaSet.has(a.user_id));
  if (!pendientes.length) return Response.json({ avisos: 0, repetidos: lista.length });

  const { data: subs } = await db.from("notif_suscripciones").select("endpoint, user_id, p256dh, auth").in("user_id", pendientes.map((a) => a.user_id));
  let enviados = 0;
  let fallidos = 0;
  for (const a of pendientes) {
    const mensaje = JSON.stringify({ titulo: "Recordatorio para mañana", cuerpo: a.cuerpo, url: "/" });
    const suyos = (subs ?? []).filter((s: { user_id: string }) => s.user_id === a.user_id);
    let alguno = false;
    for (const s of suyos) {
      try {
        const r = await enviar(s, mensaje, llaves, sujeto);
        if (r.status === 404 || r.status === 410) await db.from("notif_suscripciones").delete().eq("endpoint", s.endpoint); // el teléfono ya no existe
        if (r.ok) {
          enviados++;
          alguno = true;
        } else fallidos++;
      } catch {
        fallidos++;
      }
    }
    if (alguno) await db.from("notif_enviadas").insert({ user_id: a.user_id, fecha: a.fecha });
  }
  return Response.json({ avisos: pendientes.length, enviados, fallidos });
});
