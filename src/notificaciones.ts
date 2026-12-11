// Avisos en el teléfono (Web Push). El servidor manda un recordatorio un día antes de cada asignación.
import { supabase } from "./supabase";

export type EstadoAvisos = "sin-soporte" | "instalar-iphone" | "bloqueadas" | "activadas" | "apagadas";

const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const instalada = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const hay = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export function registrarReceptor() {
  if ("serviceWorker" in navigator && !location.pathname.startsWith("/encuesta")) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

export async function estadoAvisos(): Promise<EstadoAvisos> {
  if (esIphone() && !instalada()) return "instalar-iphone"; // en iPhone solo funcionan con la app en la pantalla de inicio
  if (!hay()) return "sin-soporte";
  if (Notification.permission === "denied") return "bloqueadas";
  const reg = await navigator.serviceWorker.getRegistration();
  const sus = await reg?.pushManager.getSubscription();
  return sus && Notification.permission === "granted" ? "activadas" : "apagadas";
}

const aBytes = (b64: string) => {
  const t = b64.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

// Devuelve un texto de error, o "" si quedaron activadas
export async function activarAvisos(): Promise<string> {
  const { data: llave, error } = await supabase.rpc("notif_llave_publica");
  if (error || !llave) return "Los avisos todavía no están listos. Avisa al administrador.";
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") return "No diste permiso para las notificaciones.";
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  let sus = await reg.pushManager.getSubscription();
  if (!sus) sus = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(String(llave)) });
  const j = sus.toJSON();
  const { error: e2 } = await supabase.rpc("notif_guardar", { p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth });
  if (e2) return "No se pudo guardar: " + e2.message;
  return "";
}

export async function apagarAvisos() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sus = await reg?.pushManager.getSubscription();
  if (!sus) return;
  await supabase.rpc("notif_quitar", { p_endpoint: sus.endpoint });
  await sus.unsubscribe();
}

// Aviso de muestra, para ver cómo se verán (no pasa por el servidor)
export async function avisoDePrueba() {
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification("Así se verán tus recordatorios", {
    body: "Un día antes de cada asignación te llegará un aviso como este.",
    icon: "/icono-app-192.png",
    tag: "prueba",
  });
}
