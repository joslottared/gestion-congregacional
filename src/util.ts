export const pad = (n: number) => String(n).padStart(2, "0");

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const soloNum = (v: string) => v.replace(/\D/g, "").slice(0, 4);

export const nombreCorto = (p: { nombre_comun: string | null; nombre: string }) =>
  p.nombre_comun?.trim() || p.nombre;

export function mesDeHoy() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function sigMes(m: string) {
  const [y, mm] = m.split("-").map(Number);
  const d = new Date(y, mm, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function mesAntes(m: string) {
  const [y, mm] = m.split("-").map(Number);
  const d = new Date(y, mm - 2, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function etiquetaMes(m: string) {
  if (!m) return "";
  const t = new Date(m + "-01T12:00:00").toLocaleDateString("es-MX", {
    month: "long",
    year: "numeric",
  });
  return t.charAt(0).toUpperCase() + t.slice(1);
}  