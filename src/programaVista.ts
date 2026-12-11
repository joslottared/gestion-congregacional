// Reglas de qué partes se ven en cada reunión y a qué grupo le toca el aseo y la hospitalidad.
// Las comparten la pestaña Programa y "Mis asignaciones", para que las dos digan lo mismo.
import { hoyISO } from "./util";
import { tituloCancion } from "./catalogos";

export type Reunion = "entre_semana" | "fin_semana";
export type ParteGuardada = {
  semana: string;
  orden: number;
  seccion: string;
  numero: number | null;
  titulo: string;
  minutos: number | null;
  tipo: string;
  requiere_ayudante: boolean;
  asignado_id: number | null;
  ayudante_id: number | null;
  asignado_texto: string | null;
  titulo_manual: string | null;
  minutos_manual: number | null;
};
export type Ajuste = { semana: string; cancelada: boolean; visita_sc: boolean; aseo_grupo: number | null; hospi_grupo: number | null };
export type Rotacion = { tipo: string; semana: string; grupo_id: number };
export type Grupo = { id: number; nombre: string };

export const NOMBRE_REUNION: Record<Reunion, string> = {
  entre_semana: "Entre semana",
  fin_semana: "Fin de semana",
};
export const AZUL = "#1f3a5f";
// Colores de las secciones del cuaderno (reunión de entre semana)
const SECCION: Record<string, { nombre: string; color: string }> = {
  apertura: { nombre: "", color: "#555" },
  tesoros: { nombre: "Tesoros de la Biblia", color: "#2a6b6b" },
  maestros: { nombre: "Seamos mejores maestros", color: "#9a6b12" },
  vida: { nombre: "Nuestra vida cristiana", color: "#8c2f39" },
  cierre: { nombre: "", color: "#555" },
  general: { nombre: "", color: "#555" },
};
// Bandas de la reunión de fin de semana (van con el color del tema de La Atalaya de esa semana)
const SECCION_FIN: Record<string, string> = { publica: "Reunión pública", atalaya: "La Atalaya" };
// Nombre y color de la banda de una parte
// Color complementario (tono opuesto), con la misma oscuridad para que combine con el del tema
export function colorComplementario(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#5f441f";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let l = (max + min) / 2;
  let s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = !d ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 180 + 360) % 360; // tono opuesto
  s = Math.min(0.6, Math.max(0.4, s));
  l = Math.min(0.38, Math.max(0.28, l));
  const f = (k0: number) => {
    const k = (k0 + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
// Fin de semana: La Atalaya lleva el color del tema y la reunión pública (discurso) su complementario
export const seccionDe = (reunion: Reunion, seccion: string, colorSemana: string) =>
  reunion === "fin_semana"
    ? { nombre: SECCION_FIN[seccion] ?? "", color: seccion === "publica" ? colorComplementario(colorSemana) : colorSemana }
    : SECCION[seccion] ?? SECCION.general;

// Parte opcional de capitán de servicio (orden 95). Puede utilizarse en cualquier reunión
// de fin de semana si la congregación la necesita.
export const ORDEN_CAPITAN = 95;
export const llevaCapitan = (reunion: Reunion, _semana: string) => reunion === "fin_semana";

// Roles de apoyo de cada reunión: los desempeñan hermanos
export const ROLES_APOYO: [string, string][] = [
  ["puerta", "Acomodador (puerta)"],
  ["auditorio", "Acomodador (auditorio)"],
  ["plataforma", "Plataforma"],
  ["mic_izq", "Micrófono izquierdo"],
  ["mic_der", "Micrófono derecho"],
];

export const sumarDias = (f: string, n: number) => {
  const d = new Date(f + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
// Lunes de la semana de una fecha
export const lunesDe = (f: string) => {
  const d = new Date(f + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
// Lunes de la semana actual
export const lunesDeHoy = () => lunesDe(hoyISO());
// Día de cada reunión: 0 = lunes … 6 = domingo (se suma al lunes de la semana).
// El habitual se guarda en programa_dias y el de una semana en particular en programa_semanas.dia.
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const DIA_HABITUAL: Record<Reunion, number> = { entre_semana: 1, fin_semana: 6 };
// "Martes 10 de noviembre"
export const fechaConDia = (f: string) => {
  const t = new Date(f + "T12:00:00").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export const fechaLarga = (f: string) =>
  new Date(f + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "long" });

// El título del discurso público se guarda en titulo_manual, sin el prefijo "Discurso público:"
export const temaDiscurso = (p: { titulo_manual: string | null }) => (p.titulo_manual ?? "").replace(/^discurso p[uú]blico:?\s*/i, "");

// Partes de una semana tal como se muestran (lista = partes guardadas de esa semana y reunión, por orden)
export function partesVisibles(lista: ParteGuardada[], reunion: Reunion, visita: boolean): ParteGuardada[] {
  // las canciones llevan su título junto al número (también si se cambió el número a mano)
  const base = (x: ParteGuardada) => {
    const titulo = x.titulo_manual || x.titulo;
    return { ...x, titulo: x.tipo === "cancion" ? tituloCancion(titulo) : titulo, minutos: x.minutos_manual ?? x.minutos };
  };
  // Entre semana: en la visita del superintendente de circuito, el estudio bíblico de la congregación
  // se cambia por su discurso (30 min) y ya no lleva lector
  if (reunion === "entre_semana") {
    if (!visita) return lista.filter((x) => x.tipo !== "lector").map(base);
    return lista
      .filter((x) => x.tipo !== "lector")
      .map((x) =>
        x.tipo === "estudio"
          ? { ...x, titulo: x.titulo_manual ?? "Discurso del superintendente de circuito", minutos: x.minutos_manual ?? 30, tipo: "publico" }
          : base(x)
      );
  }
  // Fin de semana. Normal: presidente, canción inicial, discurso público (30), canción, La Atalaya (60) y lector.
  // Con visita: sin discurso público ni lector; intervención 1, canción, La Atalaya (30) e intervención 2.
  const inicial = lista
    .filter((x) => x.orden === 90)
    .map((x) => ({ ...x, seccion: "apertura", titulo: x.asignado_texto?.trim() ? tituloCancion(`Canción ${x.asignado_texto.trim()}`) : x.titulo_manual ?? x.titulo }));
  const extra = (orden: number, titulo: string, seccion: string) =>
    lista.filter((x) => x.orden === orden).map((x) => ({ ...x, seccion, titulo: x.titulo_manual ?? titulo, minutos: x.minutos_manual ?? 30 }));
  const salida: ParteGuardada[] = [];
  let yaAtalaya = false;
  for (const x of lista.filter((y) => y.orden < 90)) {
    if (x.tipo === "publico") {
      if (visita) salida.push(...extra(101, "Intervención 1", "publica"));
      else {
        const tema = temaDiscurso(x);
        salida.push({ ...x, seccion: "publica", titulo: tema ? `Discurso público: ${tema}` : "Discurso público", minutos: x.minutos_manual ?? x.minutos });
      }
    } else if (x.tipo === "atalaya") {
      yaAtalaya = true;
      salida.push({ ...base(x), seccion: "atalaya", minutos: x.minutos_manual ?? (visita ? 30 : 60) });
      if (visita) salida.push(...extra(103, "Intervención 2", "cierre"));
    } else if (x.tipo === "lector") {
      if (!visita) salida.push({ ...base(x), seccion: "atalaya" });
    } else if (x.tipo === "cancion") {
      salida.push({ ...base(x), seccion: yaAtalaya ? "cierre" : "atalaya" }); // la canción de en medio abre el estudio
    } else {
      salida.push({ ...base(x), seccion: "apertura" });
      if (x.tipo === "presidente") salida.push(...inicial); // la canción va justo después del presidente
    }
  }
  return salida;
}

// Aseo y hospitalidad rotan por grupo semana a semana; una semana cancelada no cuenta y todo se recorre
export function grupoRotacion(tipo: "aseo" | "hospitalidad", semana: string, rotacion: Rotacion[], grupos: Grupo[], ajustes: Ajuste[]): number | null {
  const ancla = rotacion.find((r) => r.tipo === tipo);
  if (!ancla || !grupos.length) return null;
  // el punto de partida puede estar guardado con cualquier día (p. ej. el 1 del mes): cuenta su semana completa
  const inicio = lunesDe(ancla.semana);
  if (semana < inicio) return null;
  const canceladas = new Set(ajustes.filter((a) => a.cancelada).map((a) => a.semana));
  if (canceladas.has(semana)) return null;
  let k = 0;
  for (let f = inicio; f < semana; f = sumarDias(f, 7)) if (!canceladas.has(f)) k++;
  const i = grupos.findIndex((g) => g.id === ancla.grupo_id);
  return i < 0 ? null : grupos[(i + k) % grupos.length].id;
}
