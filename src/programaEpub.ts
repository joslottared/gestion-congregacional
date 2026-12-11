// Lee el EPUB del cuaderno "Guía de actividades para la reunión Vida y Ministerio Cristianos"
// directamente en el navegador, sin librerías. Un EPUB es un ZIP con páginas XHTML.
import { pad } from "./util";

export type ParteProg = {
  orden: number;
  seccion: "apertura" | "tesoros" | "maestros" | "vida" | "cierre" | "general";
  numero: number | null;
  titulo: string;
  minutos: number | null;
  detalle: string;
  tipo:
    | "cancion"
    | "intro"
    | "tesoro"
    | "lectura"
    | "asignacion"
    | "discurso"
    | "vida"
    | "estudio"
    | "conclusion"
    | "presidente"
    | "publico"
    | "atalaya"
    | "lector";
  requiere_ayudante: boolean;
};
export type SemanaProg = {
  reunion: "entre_semana" | "fin_semana";
  semana: string;
  titulo: string;
  lectura: string;
  partes: ParteProg[];
  color?: string | null; // color del tema de la revista (solo La Atalaya)
};

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesNum = (nombre: string) => MESES.indexOf(nombre.toLowerCase()) + 1;

// ---------- ZIP ----------
async function inflar(datos: Uint8Array): Promise<Uint8Array> {
  const flujo = new Blob([datos.slice().buffer]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

type Imagen = { metodo: number; crudo: Uint8Array };

async function leerZip(buf: ArrayBuffer, imagenes?: Map<string, Imagen>): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buf);
  const v = new DataView(buf);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("El archivo no es un EPUB válido.");
  const total = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const salida = new Map<string, Uint8Array>();
  const dec = new TextDecoder();
  for (let n = 0; n < total; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const metodo = v.getUint16(p + 10, true);
    const comprimido = v.getUint32(p + 20, true);
    const nombreLen = v.getUint16(p + 28, true);
    const extraLen = v.getUint16(p + 30, true);
    const comentLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const nombre = dec.decode(bytes.subarray(p + 46, p + 46 + nombreLen));
    p += 46 + nombreLen + extraLen + comentLen;
    const esImagen = /\.(jpe?g|png)$/i.test(nombre);
    if (!esImagen && !/\.(xhtml|opf|xml)$/i.test(nombre)) continue; // solo texto e imágenes (para el color de la portada)
    const ini = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const crudo = bytes.subarray(ini, ini + comprimido);
    if (esImagen) {
      imagenes?.set(nombre, { metodo, crudo }); // se descomprime solo la portada, si hace falta
      continue;
    }
    salida.set(nombre, metodo === 0 ? crudo : await inflar(crudo));
  }
  return salida;
}

// ---------- Páginas ----------
const limpiar = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

function fechaDeSemana(h1: string, anioBase: number, mesBase: number): string | null {
  const t = h1.toLowerCase();
  let dia = 0;
  let mes = 0;
  let anio = 0;
  let m = t.match(/^(\d{1,2})\s*[-–]\s*\d{1,2}\s+de\s+([a-záéíóúñ]+)/);
  if (m) {
    dia = +m[1];
    mes = mesNum(m[2]);
  } else {
    m = t.match(/^(\d{1,2})\s+de\s+([a-záéíóúñ]+)(?:\s+de\s+(\d{4}))?/);
    if (m) {
      dia = +m[1];
      mes = mesNum(m[2]);
      anio = m[3] ? +m[3] : 0;
    }
  }
  if (!dia || !mes) return null;
  if (!anio) anio = mes >= mesBase ? anioBase : anioBase + 1;
  return `${anio}-${pad(mes)}-${pad(dia)}`;
}

const SECCIONES: Record<string, ParteProg["seccion"]> = {
  "tesoros de la biblia": "tesoros",
  "seamos mejores maestros": "maestros",
  "nuestra vida cristiana": "vida",
};

function leerSemana(html: string, anioBase: number, mesBase: number): SemanaProg | null {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const h1 = limpiar(doc.querySelector("h1")?.textContent);
  const semana = fechaDeSemana(h1, anioBase, mesBase);
  if (!semana || !doc.querySelector("h3")) return null;

  let lectura = "";
  let seccion: ParteProg["seccion"] = "apertura";
  const partes: ParteProg[] = [];
  let actual: ParteProg | null = null;

  const nueva = (p: Omit<ParteProg, "orden">) => {
    const parte = { ...p, orden: partes.length + 1 };
    partes.push(parte);
    return parte;
  };
  // "Palabras de introducción (1 min.)" -> título limpio y minutos
  const conMinutos = (t: string) => {
    const m = t.match(/\((\d+)\s*mins?\.\)/);
    return { titulo: limpiar(t.replace(/\(\d+\s*mins?\.\)/, "")), minutos: m ? +m[1] : null };
  };

  doc.querySelectorAll("h2, h3, p").forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const t = limpiar(el.textContent);
    if (!t) return;
    if (tag === "h2") {
      const s = SECCIONES[t.toLowerCase()];
      if (s) seccion = s;
      else if (!lectura) lectura = t;
      return;
    }
    if (tag === "h3") {
      actual = null;
      for (const trozo of t.split("|").map(limpiar)) {
        if (/^canci[oó]n\s+\d+/i.test(trozo)) {
          nueva({ seccion: seccion === "vida" && partes.length > 0 && /oraci[oó]n/i.test(trozo) ? "cierre" : seccion, numero: null, titulo: trozo, minutos: null, detalle: "", tipo: "cancion", requiere_ayudante: false });
        } else if (/^palabras de (introducci[oó]n|conclusi[oó]n)/i.test(trozo)) {
          const { titulo, minutos } = conMinutos(trozo);
          const cierre = /conclusi/i.test(trozo);
          nueva({ seccion: cierre ? "cierre" : "apertura", numero: null, titulo, minutos, detalle: "", tipo: cierre ? "conclusion" : "intro", requiere_ayudante: false });
        } else {
          const m = trozo.match(/^(\d+)\.\s*(.*)$/);
          const titulo = m ? m[2] : trozo;
          let tipo: ParteProg["tipo"] = "vida";
          if (seccion === "tesoros") tipo = /lectura de la biblia/i.test(titulo) ? "lectura" : "tesoro";
          else if (seccion === "maestros") tipo = /discurso/i.test(titulo) ? "discurso" : "asignacion";
          else if (/estudio b[ií]blico de la congregaci[oó]n/i.test(titulo)) tipo = "estudio";
          actual = nueva({
            seccion,
            numero: m ? +m[1] : null,
            titulo,
            minutos: null,
            detalle: "",
            tipo,
            requiere_ayudante: tipo === "asignacion",
          });
        }
      }
      return;
    }
    // párrafo: minutos y fuente de la parte actual (se ignoran las notas que empiezan con ^)
    if (tag === "p" && actual && !t.startsWith("^")) {
      let texto = t;
      const m = texto.match(/^\((\d+)\s*mins?\.\)\s*/);
      if (m) {
        if (actual.minutos === null) actual.minutos = +m[1];
        texto = texto.slice(m[0].length);
      }
      if (texto) actual.detalle = actual.detalle ? `${actual.detalle} ${texto}` : texto;
    }
  });

  return { reunion: "entre_semana", semana, titulo: h1, lectura, partes };
}

// ---------- La Atalaya (edición de estudio) ----------
// "2-8 DE NOVIEMBRE DE 2026", "30 DE NOVIEMBRE-6 DE DICIEMBRE DE 2026" y, cuando la semana cambia de año,
// "28 DE DICIEMBRE DE 2026-3 DE ENERO DE 2027" (el primer mes también lleva su año)
export function fechaDeRango(t: string): string | null {
  const m = t
    .toLowerCase()
    .match(/^(\d{1,2})(?:\s+de\s+([a-záéíóúñ]+)(?:\s+de\s+(\d{4}))?)?\s*[-–]\s*(\d{1,2})\s+de\s+([a-záéíóúñ]+)\s+de\s+(\d{4})/);
  if (!m) return null;
  const mes2 = mesNum(m[5]);
  const mes1 = m[2] ? mesNum(m[2]) : mes2;
  if (!mes1 || !mes2) return null;
  const anio = m[3] ? +m[3] : +m[6] - (mes1 > mes2 ? 1 : 0);
  return `${anio}-${pad(mes1)}-${pad(+m[1])}`;
}

function leerEstudio(html: string): SemanaProg | null {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const semana = fechaDeRango(limpiar(doc.querySelector('p[class*="contextTtl"]')?.textContent));
  const titulo = limpiar(doc.querySelector("h1")?.textContent);
  const canciones = Array.from(doc.querySelectorAll('p[class*="pubRefs"]'))
    .map((e) => limpiar(e.textContent).match(/^canci[oó]n\s+(\d+)/i)?.[1])
    .filter((n): n is string => !!n);
  if (!semana || !titulo || !canciones.length) return null; // no es un artículo de estudio
  const base = { seccion: "general" as const, numero: null, minutos: null, detalle: "", requiere_ayudante: false };
  const filas: Omit<ParteProg, "orden">[] = [
    { ...base, titulo: "Presidente", tipo: "presidente" },
    { ...base, titulo: "Discurso público", minutos: 30, tipo: "publico" },
    { ...base, titulo: `Canción ${canciones[0]}`, tipo: "cancion" },
    { ...base, titulo: `Estudio de La Atalaya: ${titulo}`, minutos: 60, tipo: "atalaya" },
    { ...base, titulo: "Lector", tipo: "lector" },
    { ...base, titulo: `Canción ${canciones[canciones.length - 1]} y oración`, tipo: "cancion" },
  ];
  return { reunion: "fin_semana", semana, titulo, lectura: "", partes: filas.map((f, i) => ({ ...f, orden: i + 1 })) };
}

// ---------- Color del tema (portada de La Atalaya) ----------
const aHsl = (r: number, g: number, b: number): [number, number, number] => {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
};
const aHex = (h: number, s: number, l: number) => {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

// Busca la portada en el OPF y saca su color dominante, oscurecido para que el texto blanco se lea encima.
// Si algo falla devuelve null y la pantalla usa el azul de siempre (el color también se puede cambiar a mano).
async function colorPortada(opf: string, imagenes: Map<string, Imagen>): Promise<string | null> {
  try {
    if (!imagenes.size) return null;
    const attr = (tag: string, n: string) => tag.match(new RegExp(`\\b${n}="([^"]*)"`))?.[1] ?? "";
    const items = opf.match(/<item\b[^>]*>/g) ?? [];
    const idPortada = attr(opf.match(/<meta\b[^>]*name="cover"[^>]*>/)?.[0] ?? "", "content");
    const item =
      items.find((i) => /cover-image/.test(attr(i, "properties"))) ??
      items.find((i) => idPortada && attr(i, "id") === idPortada) ??
      items.find((i) => /^image\//.test(attr(i, "media-type")) && /cover|portada/i.test(attr(i, "href")));
    const href = item ? decodeURIComponent(attr(item, "href")).split("/").pop() ?? "" : "";
    const nombres = [...imagenes.keys()];
    const nombre =
      (href && nombres.find((n) => n.split("/").pop() === href)) ||
      nombres.reduce((a, b) => (imagenes.get(b)!.crudo.length > imagenes.get(a)!.crudo.length ? b : a)); // sin portada declarada: la imagen más grande
    const img = imagenes.get(nombre)!;
    const datos = img.metodo === 0 ? img.crudo : await inflar(img.crudo);
    const bmp = await createImageBitmap(new Blob([datos.slice().buffer]));
    const lado = 48;
    const lienzo = document.createElement("canvas");
    lienzo.width = lado;
    lienzo.height = lado;
    const ctx = lienzo.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, lado, lado);
    const px = ctx.getImageData(0, 0, lado, lado).data;
    // se agrupan los píxeles con color (ni grises, ni casi blancos o negros) por tono, en 24 franjas
    const franjas = Array.from({ length: 24 }, () => ({ peso: 0, x: 0, y: 0, s: 0 }));
    let conColor = 0;
    for (let i = 0; i < px.length; i += 4) {
      const [h, s, l] = aHsl(px[i], px[i + 1], px[i + 2]);
      if (s < 0.3 || l < 0.15 || l > 0.85) continue;
      conColor++;
      const f = franjas[Math.floor(h / 15) % 24];
      const rad = (h * Math.PI) / 180;
      f.peso += s;
      f.x += Math.cos(rad) * s;
      f.y += Math.sin(rad) * s;
      f.s += s * s;
    }
    if (conColor < (px.length / 4) * 0.04) return null; // portada casi sin color
    const top = franjas.reduce((a, b) => (b.peso > a.peso ? b : a));
    let tono = (Math.atan2(top.y, top.x) * 180) / Math.PI;
    if (tono < 0) tono += 360;
    const sat = Math.min(0.7, Math.max(0.4, top.s / top.peso));
    return aHex(tono, sat, 0.33);
  } catch {
    return null;
  }
}

export async function leerEpub(buf: ArrayBuffer): Promise<SemanaProg[]> {
  const imagenes = new Map<string, Imagen>();
  const archivos = await leerZip(buf, imagenes);
  const dec = new TextDecoder();
  const opf = [...archivos.entries()].find(([n]) => n.endsWith(".opf"));
  const tituloLibro = opf ? dec.decode(opf[1]).match(/<dc:title>([^<]*)</)?.[1] ?? "" : "";
  const nombres = [...archivos.keys()].filter((n) => n.endsWith(".xhtml") && !n.includes("-extracted")).sort();

  if (/atalaya/i.test(tituloLibro)) {
    const estudios: SemanaProg[] = [];
    for (const n of nombres) {
      const e = leerEstudio(dec.decode(archivos.get(n)));
      if (e) estudios.push(e);
    }
    if (!estudios.length) throw new Error("No encontré artículos de estudio en este archivo.");
    const color = opf ? await colorPortada(dec.decode(opf[1]), imagenes) : null;
    for (const e of estudios) e.color = color;
    return estudios.sort((a, b) => a.semana.localeCompare(b.semana));
  }

  const anioBase = +(tituloLibro.match(/\d{4}/)?.[0] ?? 0);
  const mesBase = MESES.map((m, i) => (tituloLibro.toLowerCase().includes(m) ? i + 1 : 0)).filter(Boolean)[0] ?? 0;
  if (!anioBase || !mesBase) throw new Error("No pude saber de qué meses es el cuaderno. ¿Es el EPUB de la Guía de actividades o de La Atalaya (edición de estudio)?");

  const semanas: SemanaProg[] = [];
  for (const n of nombres) {
    const s = leerSemana(dec.decode(archivos.get(n)), anioBase, mesBase);
    if (s) semanas.push(s);
  }
  if (!semanas.length) throw new Error("No encontré semanas en este archivo.");
  return semanas.sort((a, b) => a.semana.localeCompare(b.semana));
}
