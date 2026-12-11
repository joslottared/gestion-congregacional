import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { etiquetaMes, soloNum } from "./util";

type Grupo = { id: number; nombre: string };
type Pub = { id: number; nombre: string; grupo_id: number | null };
type Inf = {
  id: number;
  publicador_id: number;
  participo: boolean;
  cursos: number;
  horas: number;
  precursor_auxiliar: boolean;
  comentarios: string | null;
};
type Tablero = { mes: string; mi_grupo: number | null; grupos: Grupo[]; pubs: Pub[]; infs: Inf[] };
type Filtro = "todos" | "pendientes" | "recibidos" | "participaron" | "no";
const ETIQUETA_FILTRO: Record<Filtro, string> = {
  todos: "Todos",
  pendientes: "Pendientes",
  recibidos: "Informaron",
  participaron: "Participaron",
  no: "No participaron",
};
type Edit = { pub: Pub; inf: Inf | null } | null;

const formVacio = { participo: true, cursos: "", horas: "", aux: false, coment: "" };
const filaCheck = { display: "flex", gap: 10, alignItems: "center", marginBottom: 12, fontSize: 16 } as const;

export default function Informes({ esAdmin }: { esAdmin: boolean }) {
  const [mes, setMes] = useState("");
  const [datos, setDatos] = useState<Tablero | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [cargando, setCargando] = useState(true);
  const [edit, setEdit] = useState<Edit>(null);
  const [f, setF] = useState(formVacio);
  const [msg, setMsg] = useState("");

  async function cargar() {
    setCargando(true);
    const { data } = await supabase.rpc("tablero_mes", { p_mes: mes ? mes + "-01" : null });
    if (data) {
      setDatos(data as Tablero);
      if (!mes) setMes((data as Tablero).mes.slice(0, 7));
    }
    setCargando(false);
  }

  useEffect(() => {
    if (datos && datos.mes.slice(0, 7) === mes) return;
    cargar();
  }, [mes]);

  async function borrar(i: Inf, nombre: string) {
    if (!esAdmin || !confirm(`¿Borrar el informe de ${nombre}?`)) return;
    await supabase.from("informes").delete().eq("id", i.id);
    cargar();
  }

  function abrirForm(p: Pub, i: Inf | null) {
    setEdit({ pub: p, inf: i });
    setF({
      participo: i ? i.participo : true,
      cursos: i ? String(i.cursos) : "",
      horas: i ? String(i.horas) : "",
      aux: i ? i.precursor_auxiliar : false,
      coment: i?.comentarios ?? "",
    });
    setMsg("");
    window.scrollTo(0, 0);
  }

  async function guardarForm() {
    if (!esAdmin || !edit) return;
    const cursos = Number(f.cursos) || 0;
    const horas = Number(f.horas) || 0;
    const cambios = {
      participo: f.participo || f.aux || cursos > 0 || horas > 0,
      cursos,
      horas,
      precursor_auxiliar: f.aux,
      comentarios: f.coment.trim() || null,
    };
    const { error } = edit.inf
      ? await supabase.from("informes").update(cambios).eq("id", edit.inf.id)
      : await supabase
          .from("informes")
          .insert({ ...cambios, publicador_id: edit.pub.id, mes: mes + "-01" });
    if (error) {
      setMsg("No se pudo guardar: " + error.message);
      return;
    }
    setEdit(null);
    cargar();
  }

  const grupos = datos?.grupos ?? [];
  const pubs = datos?.pubs ?? [];
  const infs = datos?.infs ?? [];
  const miGrupo = datos?.mi_grupo ?? null;
  const informeDe = (pid: number) => infs.find((i) => i.publicador_id === pid);

  const recibidos = pubs.filter((p) => informeDe(p.id)).length;
  const pct = pubs.length ? Math.round((recibidos / pubs.length) * 100) : 0;
  const horas = infs.reduce((s, i) => s + i.horas, 0);
  const cursos = infs.reduce((s, i) => s + i.cursos, 0);
  const aux = infs.filter((i) => i.precursor_auxiliar).length;
  const titulo = etiquetaMes(mes);

  const bloques = [...grupos]
    .sort((a, b) => Number(b.id === miGrupo) - Number(a.id === miGrupo))
    .map((g) => ({ id: g.id, titulo: g.nombre, lista: pubs.filter((p) => p.grupo_id === g.id) }));
  const sinGrupo = pubs.filter((p) => p.grupo_id === null);
  if (sinGrupo.length) bloques.push({ id: 0, titulo: "Sin grupo", lista: sinGrupo });

  // "No participaron" son los que informaron que no salieron; los que no han informado quedan en Pendientes
  const pasa = (p: Pub) => {
    const i = informeDe(p.id);
    if (filtro === "todos") return true;
    if (filtro === "recibidos") return !!i;
    if (filtro === "participaron") return !!i && i.participo;
    if (filtro === "no") return !!i && !i.participo;
    return !i;
  };
  const noParticiparon = infs.filter((i) => !i.participo).length;

  return (
    <div className="inf">
      <div className="inf-top">
        <div>
          <h2>Informes de {titulo}</h2>
          <p className="inf-sub">{esAdmin ? "Toda la congregación" : "Tu grupo aparece primero"}</p>
        </div>
        {esAdmin && (
          <input
            type="month"
            value={mes}
            onChange={(e) => {
              setEdit(null);
              setMes(e.target.value);
            }}
          />
        )}
      </div>

      {esAdmin && edit && (
        <div className="card">
          <h3>{edit.inf ? "Editar informe" : "Capturar informe"}</h3>
          <p className="inf-sub" style={{ marginBottom: 12 }}>
            {edit.pub.nombre} · {titulo}
          </p>
          <label style={filaCheck}>
            <input
              type="checkbox"
              style={{ width: 24, height: 24 }}
              checked={f.participo}
              onChange={(e) => setF({ ...f, participo: e.target.checked })}
            />
            Participó en el ministerio
          </label>
          <div className="grid2">
            <div>
              <label className="et">Cursos bíblicos</label>
              <input
                className="campo"
                inputMode="numeric"
                value={f.cursos}
                onChange={(e) => setF({ ...f, cursos: soloNum(e.target.value) })}
              />
            </div>
            <div>
              <label className="et">Horas</label>
              <input
                className="campo"
                inputMode="numeric"
                value={f.horas}
                onChange={(e) => setF({ ...f, horas: soloNum(e.target.value) })}
              />
            </div>
          </div>
          <label style={filaCheck}>
            <input
              type="checkbox"
              style={{ width: 24, height: 24 }}
              checked={f.aux}
              onChange={(e) => setF({ ...f, aux: e.target.checked })}
            />
            Precursor auxiliar este mes
          </label>
          <label className="et">Comentario (opcional)</label>
          <textarea
            className="campo"
            rows={2}
            maxLength={300}
            value={f.coment}
            onChange={(e) => setF({ ...f, coment: e.target.value })}
          />
          <div className="filas">
            <button className="btn" onClick={guardarForm}>
              Guardar
            </button>
            <button className="btn btn-sec" onClick={() => setEdit(null)}>
              Cancelar
            </button>
          </div>
          {msg && <p style={{ color: "#a4262c", marginBottom: 0 }}>{msg}</p>}
        </div>
      )}

      <div className="inf-resumen">
        <div className="inf-card inf-wide">
          <div className="n">
            {recibidos} <span style={{ fontSize: 16, fontWeight: 400 }}>de {pubs.length} informes</span>
          </div>
          <div className="t">{pct}% recibido</div>
          <div className="inf-barra">
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="inf-tres">
          <button className="inf-card" onClick={() => setFiltro("pendientes")}>
            <div className="n">{pubs.length - recibidos}</div>
            <div className="t">Pendientes</div>
          </button>
          <button className="inf-card" onClick={() => setFiltro("participaron")}>
            <div className="n">{infs.length - noParticiparon}</div>
            <div className="t">Participaron</div>
          </button>
          <button className="inf-card" onClick={() => setFiltro("no")}>
            <div className="n">{noParticiparon}</div>
            <div className="t">No participaron</div>
          </button>
        </div>
        <div className="inf-card">
          <div className="n">{cursos}</div>
          <div className="t">Cursos bíblicos</div>
        </div>
        <div className="inf-card">
          <div className="n">{horas}</div>
          <div className="t">Horas ({aux} aux.)</div>
        </div>
      </div>

      <div className="inf-filtros">
        {(["todos", "recibidos", "participaron", "no", "pendientes"] as Filtro[]).map((x) => (
          <button key={x} className={filtro === x ? "on" : ""} onClick={() => setFiltro(x)}>
            {ETIQUETA_FILTRO[x]}
          </button>
        ))}
      </div>

      {cargando && <p className="inf-aviso">Cargando...</p>}

      {!cargando &&
        bloques.map((b) => {
          const visibles = b.lista.filter(pasa);
          if (visibles.length === 0) return null;
          const rec = b.lista.filter((p) => informeDe(p.id)).length;
          const pg = b.lista.length ? Math.round((rec / b.lista.length) * 100) : 0;
          return (
            <div key={b.id} className="inf-grupo">
              <div className="inf-grupo-h">
                <div className="fila">
                  <span>
                    {b.titulo}
                    {b.id === miGrupo && <span className="chip">Tu grupo</span>}
                  </span>
                  <span>
                    {rec}/{b.lista.length}
                  </span>
                </div>
                <div className="inf-barra">
                  <div style={{ width: `${pg}%` }} />
                </div>
              </div>
              {visibles.map((p) => {
                const i = informeDe(p.id);
                return (
                  <div key={p.id} className="inf-fila">
                    <div>
                      <div className="inf-nombre">{p.nombre}</div>
                      {i && (
                        <div className="inf-det">
                          {i.participo ? "Participó" : "No participó"}
                          {i.cursos > 0 && ` · ${i.cursos} cursos`}
                          {i.horas > 0 && ` · ${i.horas} h`}
                          {i.precursor_auxiliar && " · Aux."}
                        </div>
                      )}
                      {i?.comentarios && <div className="inf-coment">“{i.comentarios}”</div>}
                    </div>
                    <div className="inf-der">
                      <span className={`inf-badge ${i ? "inf-ok" : "inf-pen"}`}>
                        {i ? "Recibido" : "Pendiente"}
                      </span>
                      {esAdmin && (
                        <div className="acciones" style={{ justifyContent: "flex-end" }}>
                          <button
                            className="inf-borrar"
                            style={{ color: "#1f3a5f" }}
                            onClick={() => abrirForm(p, i ?? null)}
                          >
                            {i ? "Editar" : "Capturar"}
                          </button>
                          {i && (
                            <button className="inf-borrar" onClick={() => borrar(i, p.nombre)}>
                              Borrar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}

      {!esAdmin && <p className="inf-aviso">Vista de solo lectura</p>}
    </div>
  );
}