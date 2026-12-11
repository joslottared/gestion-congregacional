import { useEffect, useState } from "react";
import { supabase } from "./supabase";

type Fila = { pid: number; nombre: string; evento: string; mes: string };
type Manual = { sordos: number; ciegos: number; encarcelados: number; territorios: number; sin_abarcar: number };
type Asist = { fin_semana: number; entre_semana: number; meses_fin: number; meses_entre: number };
const VACIO: Manual = { sordos: 0, ciegos: 0, encarcelados: 0, territorios: 0, sin_abarcar: 0 };
const CAMPOS: [keyof Manual, string][] = [
  ["sordos", "Publicadores sordos (lengua de señas)"],
  ["ciegos", "Publicadores ciegos"],
  ["encarcelados", "Publicadores encarcelados / confinados"],
  ["territorios", "Número total de territorios"],
  ["sin_abarcar", "Territorios sin abarcar"],
];

function anioServicio() {
  const h = new Date();
  return h.getMonth() >= 8 ? h.getFullYear() + 1 : h.getFullYear();
}
const mesCorto = (m: string) =>
  new Date(m + "T00:00:00").toLocaleDateString("es-MX", { month: "short", year: "numeric" });

export default function S10() {
  const [anio, setAnio] = useState(anioServicio());
  const [filas, setFilas] = useState<Fila[]>([]);
  const [asist, setAsist] = useState<Asist | null>(null);
  const [man, setMan] = useState<Manual>(VACIO);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      setMsg("");
      const [a, b, c] = await Promise.all([
        supabase.rpc("s10_anio", { p_anio: anio }),
        supabase.rpc("s10_asistencia", { p_anio: anio }),
        supabase.from("s10_manual").select("*").eq("anio", anio).maybeSingle(),
      ]);
      if (a.error) setMsg(a.error.message);
      setFilas((a.data as Fila[]) ?? []);
      setAsist((b.data as Asist) ?? null);
      setMan({ ...VACIO, ...(c.data ?? {}) });
    })();
  }, [anio]);

  async function guardar() {
    const { error } = await supabase.from("s10_manual").upsert({ anio, ...man });
    setMsg(error ? error.message : "Guardado ✓");
  }

  const grupo = (e: string) => filas.filter((f) => f.evento === e);
  const bloque = (titulo: string, e: string, nota: string) => {
    const l = grupo(e);
    return (
      <details style={{ marginBottom: 8 }}>
        <summary>
          <b>{titulo}: {l.length}</b>
        </summary>
        <p style={{ fontSize: 13, opacity: 0.7 }}>{nota}</p>
        <ul>
          {l.map((f) => (
            <li key={f.pid + f.mes}>{f.nombre} — {mesCorto(f.mes)}</li>
          ))}
        </ul>
      </details>
    );
  };

  return (
    <div>
      <h2>S-10 · Análisis de la congregación</h2>
      <label>
        Año de servicio{" "}
        <input type="number" value={anio} onChange={(e) => setAnio(+e.target.value)} style={{ width: 80 }} />
      </label>
      <p style={{ fontSize: 13, opacity: 0.7 }}>
        Sep {anio - 1} – Ago {anio}. Un mes sin informe cuenta como "no participó".
        Necesita informes desde abril {anio - 2}; si faltan, las cifras salen incompletas.
      </p>
      {msg && <p>{msg}</p>}

      <h3>Asistencia promedio</h3>
      {asist && (
        <p>
          Fin de semana: <b>{asist.fin_semana}</b> ({asist.meses_fin}/12 meses con datos) · Entre semana:{" "}
          <b>{asist.entre_semana}</b> ({asist.meses_entre}/12)
        </p>
      )}

      <h3>Publicadores</h3>
      {bloque("Activos (mar–ago)", "activo", "Participaron al menos un mes de marzo a agosto.")}
      {bloque("Inactivos", "inactivo", "Mes en que cumplieron 6 meses seguidos sin participar.")}
      {bloque("Reactivados", "reactivado", "Mes en que volvieron a informar tras estar inactivos.")}

      <h3>Datos manuales</h3>
      {CAMPOS.map(([k, t]) => (
        <p key={k}>
          <label>
            {t}{" "}
            <input
              type="number"
              min={0}
              value={man[k]}
              onChange={(e) => setMan({ ...man, [k]: +e.target.value })}
              style={{ width: 70 }}
            />
          </label>
        </p>
      ))}
      <button onClick={guardar}>Guardar</button>
    </div>
  );
}