import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { etiquetaMes, hoyISO, mesAntes, mesDeHoy, sigMes } from "./util";

export type Tipo = "entre_semana" | "fin_semana";
export type Reunion = { id: number; fecha: string; tipo: Tipo; asistencia: number };

export const NOMBRE_TIPO: Record<Tipo, string> = {
  entre_semana: "Reunión de entre semana",
  fin_semana: "Reunión del fin de semana",
};

export function fechaCorta(f: string) {
  return new Date(f + "T12:00:00").toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}
export function resumenTipo(lista: Reunion[], tipo: Tipo) {
  const items = lista
    .filter((r) => r.tipo === tipo)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const total = items.reduce((s, r) => s + r.asistencia, 0);
  const promedio = items.length ? Math.round(total / items.length) : 0;
  return { items, total, promedio };
}
export async function cargarReuniones(mes: string): Promise<Reunion[]> {
  const { data } = await supabase
    .from("reuniones")
    .select("*")
    .gte("fecha", mes + "-01")
    .lt("fecha", sigMes(mes) + "-01")
    .order("fecha");
  return (data ?? []) as Reunion[];
}

const tipoDe = (fecha: string): Tipo => {
  const d = new Date(fecha + "T12:00:00").getDay();
  return d === 0 || d === 6 ? "fin_semana" : "entre_semana";
};

export default function Asistencia({ esAdmin }: { esAdmin: boolean }) {
  const [mes, setMes] = useState(mesDeHoy());
  const [lista, setLista] = useState<Reunion[]>([]);
  const [fecha, setFecha] = useState(hoyISO());
  const [tipo, setTipo] = useState<Tipo>(tipoDe(hoyISO()));
  const [cuantos, setCuantos] = useState("");
  const [msg, setMsg] = useState("");
  const [cargando, setCargando] = useState(true);

  async function cargar() {
    setCargando(true);
    setLista(await cargarReuniones(mes));
    setCargando(false);
  }

  useEffect(() => {
    cargar();
  }, [mes]);

  function cambiarFecha(f: string) {
    setFecha(f);
    if (f) setTipo(tipoDe(f));
  }

  async function guardar() {
    const n = Number(cuantos);
    if (!fecha || cuantos.trim() === "" || !Number.isInteger(n) || n < 0) {
      setMsg("Escribe la fecha y el número de asistentes");
      return;
    }
    const { error } = await supabase
      .from("reuniones")
      .upsert({ fecha, tipo, asistencia: n }, { onConflict: "fecha,tipo" });
    if (error) {
      setMsg("No se pudo guardar. La fecha debe ser de este mes o del mes anterior.");
      return;
    }
    setMsg("Guardado ✅");
    setCuantos("");
    const m = fecha.slice(0, 7);
    if (m !== mes) setMes(m);
    else cargar();
  }

  function editar(r: Reunion) {
    setFecha(r.fecha);
    setTipo(r.tipo);
    setCuantos(String(r.asistencia));
    setMsg("");
    window.scrollTo(0, 0);
  }

  async function borrar(r: Reunion) {
    if (!confirm(`¿Borrar la asistencia del ${fechaCorta(r.fecha)}?`)) return;
    await supabase.from("reuniones").delete().eq("id", r.id);
    cargar();
  }

  const hoyMes = mesDeHoy();

  return (
    <div className="inf">
      <div className="inf-top">
        <div>
          <h2>Asistencia a las reuniones</h2>
          <p className="inf-sub">{etiquetaMes(mes)}</p>
        </div>
        {esAdmin ? (
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        ) : (
          <div className="mes-sel">
            <button className={mes === mesAntes(hoyMes) ? "on" : ""} onClick={() => setMes(mesAntes(hoyMes))}>
              Mes anterior
            </button>
            <button className={mes === hoyMes ? "on" : ""} onClick={() => setMes(hoyMes)}>
              Este mes
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Registrar asistencia</h3>
        <label className="et">Fecha de la reunión</label>
        <input className="campo" type="date" value={fecha} onChange={(e) => cambiarFecha(e.target.value)} />
        <label className="et">Reunión</label>
        <select className="campo" value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)}>
          <option value="entre_semana">Entre semana</option>
          <option value="fin_semana">Fin de semana</option>
        </select>
        <label className="et">Asistencia</label>
        <input
          className="campo"
          inputMode="numeric"
          value={cuantos}
          onChange={(e) => setCuantos(e.target.value.replace(/\D/g, "").slice(0, 4))}
        />
        <button className="btn btn-bl" onClick={guardar}>
          Guardar
        </button>
        {msg && <p style={{ marginBottom: 0 }}>{msg}</p>}
      </div>

      {cargando && <p className="inf-aviso">Cargando...</p>}

      {(["entre_semana", "fin_semana"] as Tipo[]).map((t) => {
        const r = resumenTipo(lista, t);
        return (
          <div key={t} className="card">
            <h3>{NOMBRE_TIPO[t]}</h3>
            {r.items.length === 0 && <div className="sin-datos">Sin reuniones registradas</div>}
            {r.items.map((x, i) => (
              <div key={x.id} className="item">
                <div>
                  <div className="nom">
                    Semana {i + 1} · {x.asistencia}
                  </div>
                  <div className="det">{fechaCorta(x.fecha)}</div>
                </div>
                <div className="acciones" style={{ marginTop: 0 }}>
                  <button className="btn-mini" onClick={() => editar(x)}>
                    Editar
                  </button>
                  <button className="btn-mini pel" onClick={() => borrar(x)}>
                    Borrar
                  </button>
                </div>
              </div>
            ))}
            {r.items.length > 0 && (
              <div className="det" style={{ marginTop: 10 }}>
                Total: <b>{r.total}</b> · Promedio: <b>{r.promedio}</b>
              </div>
            )}
            {r.items.length > 5 && (
              <div className="aviso-adm" style={{ marginTop: 10 }}>
                Hay más de 5 reuniones; el formulario S-3 solo tiene 5 semanas.
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}