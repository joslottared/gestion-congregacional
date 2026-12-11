import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { cargarReuniones, resumenTipo, type Reunion } from "./Asistencia";
import { etiquetaMes } from "./util";

type S1 = {
  activos_calc: number;
  activos_manual: number | null;
  pub_inf: number;
  pub_cur: number;
  aux_inf: number;
  aux_hor: number;
  aux_cur: number;
  reg_inf: number;
  reg_hor: number;
  reg_cur: number;
};

const vacio: S1 = {
  activos_calc: 0,
  activos_manual: null,
  pub_inf: 0,
  pub_cur: 0,
  aux_inf: 0,
  aux_hor: 0,
  aux_cur: 0,
  reg_inf: 0,
  reg_hor: 0,
  reg_cur: 0,
};

function Fila({ t, v }: { t: string; v: number | string }) {
  return (
    <div className="s1-fila">
      <span>{t}</span>
      <b>{v}</b>
    </div>
  );
}

export default function Congregacion() {
  const [mes, setMes] = useState("");
  const [s1, setS1] = useState<S1>(vacio);
  const [reuniones, setReuniones] = useState<Reunion[]>([]);
  const [activos, setActivos] = useState("");
  const [msg, setMsg] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.rpc("mes_informe").then(({ data }) => {
      if (data) setMes(String(data).slice(0, 7));
    });
  }, []);

  async function cargar() {
    if (!mes) return;
    setCargando(true);
    setMsg("");
    const r = await supabase.rpc("resumen_s1", { p_mes: mes + "-01" });
    if (r.error) {
      setMsg("No se pudo calcular el resumen");
      setCargando(false);
      return;
    }
    const d = r.data as S1;
    setS1(d);
    setActivos(String(d.activos_manual ?? d.activos_calc));
    setReuniones(await cargarReuniones(mes));
    setCargando(false);
  }

  useEffect(() => {
    cargar();
  }, [mes]);

  async function guardarActivos() {
    const n = Number(activos);
    if (activos.trim() === "" || !Number.isInteger(n) || n < 0) {
      setMsg("Escribe un número válido");
      return;
    }
    const { error } = await supabase
      .from("informe_s1")
      .upsert({ mes: mes + "-01", activos_manual: n }, { onConflict: "mes" });
    setMsg(error ? "No se pudo guardar" : "Guardado ✅");
  }

  const entre = resumenTipo(reuniones, "entre_semana");
  const fin = resumenTipo(reuniones, "fin_semana");
  const semanas = [0, 1, 2, 3, 4];
  const filasS3 = [
    { n: "Entre semana", r: entre },
    { n: "Fin de semana", r: fin },
  ];

  return (
    <div className="inf">
      <div className="inf-top">
        <div>
          <h2>Informe de la congregación</h2>
          <p className="inf-sub">{etiquetaMes(mes)}</p>
        </div>
        <input
          className="no-print"
          type="month"
          value={mes}
          onChange={(e) => setMes(e.target.value)}
        />
      </div>

      {msg && <div className="aviso-adm">{msg}</div>}
      {cargando && <p className="inf-aviso">Cargando...</p>}

      <div className="card">
        <h3>Predicación y asistencia (S-1)</h3>

        <div className="s1-sec">
          <div className="s1-tit">Todos los publicadores activos</div>
          <div className="det">
            Personas que informaron alguna participación en el ministerio un mes o más durante los
            pasados seis meses.
          </div>
          <div className="filas" style={{ marginTop: 8 }}>
            <input
              className="campo"
              inputMode="numeric"
              value={activos}
              onChange={(e) => setActivos(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
            <button className="btn no-print" onClick={guardarActivos}>
              Guardar
            </button>
          </div>
          
          <Fila
            t="Promedio de asistencia a las reuniones del fin de semana"
            v={fin.items.length ? fin.promedio : "—"}
          />
        </div>

        <div className="s1-sec">
          <div className="s1-tit">Publicadores</div>
          <Fila t="Cantidad de informes" v={s1.pub_inf} />
          <Fila t="Cursos bíblicos" v={s1.pub_cur} />
        </div>

        <div className="s1-sec">
          <div className="s1-tit">Precursores auxiliares</div>
          <Fila t="Cantidad de informes" v={s1.aux_inf} />
          <Fila t="Horas" v={s1.aux_hor} />
          <Fila t="Cursos bíblicos" v={s1.aux_cur} />
        </div>

        <div className="s1-sec">
          <div className="s1-tit">Precursores regulares</div>
          <Fila t="Cantidad de informes" v={s1.reg_inf} />
          <Fila t="Horas" v={s1.reg_hor} />
          <Fila t="Cursos bíblicos" v={s1.reg_cur} />
          <div className="det"> </div>
        </div>
      </div>

      <div className="card">
        <h3>Asistencia a las reuniones (S-3)</h3>
        <div className="tabla-sc">
          <table className="s3">
            <thead>
              <tr>
                <th></th>
                {semanas.map((i) => (
                  <th key={i}>Sem. {i + 1}</th>
                ))}
                <th>Total</th>
                <th>Prom.</th>
              </tr>
            </thead>
            <tbody>
              {filasS3.map(({ n, r }) => (
                <tr key={n}>
                  <td>{n}</td>
                  {semanas.map((i) => (
                    <td key={i}>{r.items[i] ? r.items[i].asistencia : ""}</td>
                  ))}
                  <td>{r.items.length ? r.total : ""}</td>
                  <td>{r.items.length ? r.promedio : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button className="btn btn-sec btn-bl no-print" onClick={() => window.print()}>
        Imprimir o guardar como PDF
      </button>
    </div>
  );
}