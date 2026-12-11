import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { nombreCorto } from "./util";
import { BOSQUEJOS } from "./catalogos";
import { fechaConDia } from "./programaVista";
import { Icono } from "./BarraNav";

// Salidas de los discursantes locales a otras congregaciones (fin de semana).
// Solo las ven el administrador y los ancianos y siervos (lo asegura la base); no salen en la hoja para imprimir.
export type Salida = {
  id: number;
  semana: string;
  orador_id: number | null;
  bosquejo: number | null;
  congregacion: string | null;
  salon: string | null;
  fecha: string | null;
  hora: string | null;
};
type Pub = { id: number; nombre: string; nombre_comun: string | null; privilegio: string | null };

const esNombrado = (x: Pub) => ["anciano", "siervo ministerial"].includes((x.privilegio ?? "").toLowerCase());
const LISTA_BOSQUEJOS = Object.keys(BOSQUEJOS)
  .map(Number)
  .sort((a, b) => a - b);

// El salón se abre en el mapa. Si se pegó un enlace (https://…) se usa tal cual; si no, se busca el texto en Google Maps.
export const enlaceSalon = (salon: string) =>
  /^https?:\/\//i.test(salon.trim())
    ? salon.trim()
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(salon.trim())}`;
// Color de las salidas: naranja tostado, llamativo pero en el mismo tono apagado que el resto de la app
export const COLOR_SALIDA = "#b5531f";

// Botón "Cómo llegar" con el ícono del mapa, igual en el Programa y en Mis asignaciones
export function EnlaceMapa({ salon, texto = "Cómo llegar" }: { salon: string; texto?: string }) {
  return (
    <a className="sal-mapa" href={enlaceSalon(salon)} target="_blank" rel="noopener noreferrer">
      <Icono nombre="mapa" />
      <span>{texto}</span>
    </a>
  );
}

export const horaCorta = (h: string | null) => (h ? h.slice(0, 5) : "");
export const textoBosquejo = (n: number | null) => (n ? `${n}. ${BOSQUEJOS[n] ?? ""}`.trim() : "");

export default function Salidas({
  semana,
  fechaSugerida,
  pubs,
  soloLectura,
}: {
  semana: string;
  fechaSugerida: string;
  pubs: Pub[];
  soloLectura: boolean;
}) {
  const [salidas, setSalidas] = useState<Salida[] | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setSalidas(null);
    supabase
      .from("programa_salidas")
      .select("id, semana, orador_id, bosquejo, congregacion, salon, fecha, hora")
      .eq("semana", semana)
      .order("id")
      .then(({ data, error }) => {
        if (error) setMsg("No se pudieron leer las salidas. ¿Ya corriste el SQL de las salidas? (" + error.message + ")");
        setSalidas((data ?? []) as Salida[]);
      });
  }, [semana]);

  const nombre = (id: number | null) => {
    const p = pubs.find((x) => x.id === id);
    return p ? nombreCorto(p) : "";
  };
  const oradores = pubs.filter(esNombrado).sort((a, b) => nombreCorto(a).localeCompare(nombreCorto(b), "es"));

  async function agregar() {
    const { data, error } = await supabase
      .from("programa_salidas")
      .insert({ semana, fecha: fechaSugerida })
      .select("id, semana, orador_id, bosquejo, congregacion, salon, fecha, hora")
      .single();
    if (error) return setMsg("No se pudo agregar: " + error.message);
    setSalidas([...(salidas ?? []), data as Salida]);
    setMsg("");
  }
  // cambia en pantalla; guardar = true lo manda a la base
  async function cambiar(s: Salida, cambios: Partial<Salida>, guardar = true) {
    const antes = salidas;
    setSalidas((salidas ?? []).map((x) => (x.id === s.id ? { ...x, ...cambios } : x)));
    if (!guardar) return;
    const { error } = await supabase.from("programa_salidas").update(cambios).eq("id", s.id);
    if (error) {
      setSalidas(antes);
      setMsg("No se pudo guardar: " + error.message);
    } else setMsg("");
  }
  async function quitar(s: Salida) {
    if (!confirm("¿Quitar esta salida?")) return;
    const { error } = await supabase.from("programa_salidas").delete().eq("id", s.id);
    if (error) return setMsg("No se pudo quitar: " + error.message);
    setSalidas((salidas ?? []).filter((x) => x.id !== s.id));
  }
  const texto = (v: string) => v.trim() || null;

  if (salidas === null) return null;
  if (soloLectura && salidas.length === 0) return null;

  return (
    <div className="no-print">
      <div className="prog-banda" style={{ background: COLOR_SALIDA }}>
        Salidas de discursantes
      </div>
      {salidas.length === 0 && <p className="det" style={{ margin: "6px 0" }}>Nadie sale esta semana.</p>}
      {salidas.map((s) =>
        soloLectura ? (
          <div key={s.id} className="sal-item">
            <div className="sal-nom">{nombre(s.orador_id) || "—"}</div>
            {s.bosquejo && <div>Bosquejo {textoBosquejo(s.bosquejo)}</div>}
            <div className="det" style={{ margin: 0 }}>
              {[s.congregacion, s.fecha ? fechaConDia(s.fecha) : "", horaCorta(s.hora)].filter(Boolean).join(" · ")}
            </div>
            {s.salon && (
              <>
                {!/^https?:\/\//i.test(s.salon) && <div className="det" style={{ margin: 0 }}>{s.salon}</div>}
                <EnlaceMapa salon={s.salon} />
              </>
            )}
          </div>
        ) : (
          <div key={s.id} className="sal-item">
            <div className="prog-sel">
              <select className="campo" aria-label="Discursante" value={s.orador_id ?? ""} onChange={(e) => cambiar(s, { orador_id: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Discursante</option>
                {oradores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {nombreCorto(p)}
                  </option>
                ))}
              </select>
            </div>
            <div className="prog-sel">
              <select className="campo" aria-label="Bosquejo" value={s.bosquejo ?? ""} onChange={(e) => cambiar(s, { bosquejo: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Bosquejo</option>
                {LISTA_BOSQUEJOS.map((n) => (
                  <option key={n} value={n}>
                    {n}. {BOSQUEJOS[n]}
                  </option>
                ))}
              </select>
            </div>
            <div className="prog-sel">
              <input
                className="campo"
                aria-label="Congregación que visita"
                placeholder="Congregación que visita"
                maxLength={120}
                value={s.congregacion ?? ""}
                onChange={(e) => cambiar(s, { congregacion: e.target.value }, false)}
                onBlur={(e) => cambiar(s, { congregacion: texto(e.target.value) })}
              />
            </div>
            <div className="prog-sel">
              <input
                className="campo"
                aria-label="Salón (dirección o enlace del mapa)"
                placeholder="Salón: dirección o enlace del mapa"
                maxLength={300}
                value={s.salon ?? ""}
                onChange={(e) => cambiar(s, { salon: e.target.value }, false)}
                onBlur={(e) => cambiar(s, { salon: texto(e.target.value) })}
              />
            </div>
            <div className="prog-sel">
              <input className="campo" type="date" aria-label="Fecha" value={s.fecha ?? ""} onChange={(e) => cambiar(s, { fecha: e.target.value || null })} />
              <input className="campo" type="time" aria-label="Hora" value={horaCorta(s.hora)} onChange={(e) => cambiar(s, { hora: e.target.value || null })} />
            </div>
            <div className="acciones" style={{ marginTop: 6 }}>
              {s.salon && <EnlaceMapa salon={s.salon} texto="Ver en el mapa" />}
              <button className="btn-mini pel" onClick={() => quitar(s)}>
                Quitar
              </button>
            </div>
          </div>
        )
      )}
      {!soloLectura && (
        <button className="btn-mini" style={{ marginTop: 8 }} onClick={agregar}>
          + Agregar salida
        </button>
      )}
      {msg && <p className="det" style={{ color: "#a4262c" }}>{msg}</p>}
    </div>
  );
}
