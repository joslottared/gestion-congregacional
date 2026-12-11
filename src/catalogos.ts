// Catálogos locales opcionales.
// Añade únicamente títulos o listas que tu congregación tenga derecho a utilizar.
// Los datos originales no se distribuyen en esta plantilla.

export const CANCIONES: Record<number, string> = {};
export const BOSQUEJOS: Record<number, string> = {};

const RX_CANCION = /^canci[oó]n\\s+(\\d+)\\s*(y\\s+oraci[oó]n)?/i;

export const numeroCancion = (titulo: string): number | null => {
  const m = RX_CANCION.exec(titulo.trim());
  return m ? Number(m[1]) : null;
};

export const tituloCancion = (titulo: string): string => {
  const m = RX_CANCION.exec(titulo.trim());
  if (!m) return titulo;
  const n = Number(m[1]);
  const nombre = CANCIONES[n];
  return `Canción ${n}${m[2] ? " y oración" : ""}${nombre ? ` — ${nombre}` : ""}`;
};

export const textoCancion = (numero: string, conOracion: boolean) =>
  numero ? `Canción ${Number(numero)}${conOracion ? " y oración" : ""}` : "";

export const numeroBosquejo = (titulo: string): number | null => {
  const t = titulo.trim().toLowerCase();
  if (!t) return null;
  const k = Object.keys(BOSQUEJOS).find((n) => BOSQUEJOS[Number(n)].toLowerCase() === t);
  return k ? Number(k) : null;
};
