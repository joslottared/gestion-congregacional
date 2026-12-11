import { Suspense, lazy, useEffect, useState } from "react";
import { supabase } from "./supabase";
import Informes from "./Informes";
const Asistencia = lazy(() => import("./Asistencia"));
const Congregacion = lazy(() => import("./Congregacion"));
const Tarjetas = lazy(() => import("./Tarjetas"));
import { norm } from "./util";
const S10 = lazy(() => import("./S10"));
const Programa = lazy(() => import("./Programa"));
const Cuentas = lazy(() => import("./Cuentas"));
const VistaAnimaciones = lazy(() => import("./animaciones/VistaAnimaciones"));
const MisAsignaciones = lazy(() => import("./MisAsignaciones"));
import BarraNav, { Icono } from "./BarraNav";
type Grupo = { id: number; nombre: string };
type Pub = {
  id: number;
  nombre: string;
  nombre_comun: string | null;
  sexo: string | null;
  otras_ovejas: boolean;
  fecha_nacimiento: string | null;
  fecha_bautismo: string | null;
  grupo_id: number | null;
  privilegio: string;
  precursor: string;
  activo: boolean;
};
type Tab = "informes" | "mensual" | "asistencia" | "tarjetas" | "s10" | "programa" | "pubs" | "grupos" | "cuentas" | "mias" | "mas" | "animaciones";

const vacio = {
  nombre: "",
  nombre_comun: "",
  sexo: "",
  clase: "otras ovejas",
  fecha_nacimiento: "",
  fecha_bautismo: "",
  grupo_id: "",
  privilegio: "publicador",
  precursor: "ninguno",
};


// Pantallas de uso ocasional: se abren desde el botón "Más"
const EN_MAS: { id: Tab; texto: string; detalle: string; icono: string }[] = [
  { id: "mensual", texto: "Mensual", detalle: "S-1 y S-3 del mes", icono: "mensual" },
  { id: "asistencia", texto: "Asistencia", detalle: "Registrar las reuniones", icono: "asistencia" },
  { id: "tarjetas", texto: "Tarjetas", detalle: "S-21 para imprimir", icono: "tarjetas" },
  { id: "s10", texto: "S-10", detalle: "Activos, inactivos y reactivados", icono: "s10" },
  { id: "grupos", texto: "Grupos", detalle: "Nombres de los grupos", icono: "grupos" },
  { id: "cuentas", texto: "Cuentas", detalle: "Enlace de registro, ligar y activar cuentas", icono: "cuentas" },
  { id: "animaciones", texto: "Animaciones", detalle: "Vista previa de la pantalla de gracias de la encuesta", icono: "estrella" },
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function Admin() {
  const [tab, setTab] = useState<Tab>("informes");
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [pubs, setPubs] = useState<Pub[]>([]);
  const [nuevoGrupo, setNuevoGrupo] = useState("");
  const [f, setF] = useState(vacio);
  const [editId, setEditId] = useState<number | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtroGrupo, setFiltroGrupo] = useState("");
  const [msg, setMsg] = useState("");

  async function cargar() {
    const g = await supabase.from("grupos").select("*").order("nombre");
    const p = await supabase.from("publicadores").select("*").order("nombre");
    setGrupos(g.data ?? []);
    setPubs(p.data ?? []);
  }

  useEffect(() => {
    cargar();
  }, []);

  function cambiarTab(t: Tab) {
    setTab(t);
    setMsg("");
  }

  async function agregarGrupo() {
    if (!nuevoGrupo.trim()) return;
    const { error } = await supabase.from("grupos").insert({ nombre: nuevoGrupo.trim() });
    setMsg(error ? error.message : "Grupo agregado");
    setNuevoGrupo("");
    cargar();
  }

  async function renombrarGrupo(g: Grupo) {
    const nombre = prompt("Nuevo nombre del grupo:", g.nombre);
    if (!nombre?.trim()) return;
    await supabase.from("grupos").update({ nombre: nombre.trim() }).eq("id", g.id);
    cargar();
  }

  async function borrarGrupo(g: Grupo) {
    if (!confirm(`¿Eliminar el grupo "${g.nombre}"? Sus publicadores quedarán sin grupo.`)) return;
    await supabase.from("grupos").delete().eq("id", g.id);
    cargar();
  }

  function nuevoPub() {
    setF(vacio);
    setEditId(null);
    setMsg("");
    setMostrarForm(true);
  }

  function editarPub(p: Pub) {
    setEditId(p.id);
    setF({
      nombre: p.nombre,
      nombre_comun: p.nombre_comun ?? "",
      sexo: p.sexo ?? "",
      clase: p.otras_ovejas ? "otras ovejas" : "ungido",
      fecha_nacimiento: p.fecha_nacimiento ?? "",
      fecha_bautismo: p.fecha_bautismo ?? "",
      grupo_id: p.grupo_id ? String(p.grupo_id) : "",
      privilegio: p.privilegio,
      precursor: p.precursor,
    });
    setMsg("");
    setMostrarForm(true);
    window.scrollTo(0, 0);
  }

  function cancelarForm() {
    setMostrarForm(false);
    setEditId(null);
    setF(vacio);
  }

  async function guardarPub() {
    if (!f.nombre.trim()) {
      setMsg("Escribe el nombre completo");
      return;
    }
    const datos = {
      nombre: f.nombre.trim(),
      nombre_comun: f.nombre_comun.trim() || null,
      sexo: f.sexo || null,
      otras_ovejas: f.clase === "otras ovejas",
      fecha_nacimiento: f.fecha_nacimiento || null,
      fecha_bautismo: f.fecha_bautismo || null,
      grupo_id: f.grupo_id ? Number(f.grupo_id) : null,
      privilegio: f.privilegio,
      precursor: f.precursor,
    };
    const { error } = editId
      ? await supabase.from("publicadores").update(datos).eq("id", editId)
      : await supabase.from("publicadores").insert(datos);
    if (error) {
      setMsg(error.message);
      return;
    }
    setMsg("Guardado ✅");
    cancelarForm();
    cargar();
  }

  async function borrarPub(p: Pub) {
    if (!confirm(`¿Eliminar a ${p.nombre}? También se borrarán todos sus informes.`)) return;
    await supabase.from("publicadores").delete().eq("id", p.id);
    cargar();
  }

  async function cambiarActivo(p: Pub) {
    await supabase.from("publicadores").update({ activo: !p.activo }).eq("id", p.id);
    cargar();
  }

  const nombreGrupo = (id: number | null) =>
    grupos.find((g) => g.id === id)?.nombre ?? "Sin grupo";

  const visibles = pubs.filter((p) => {
    const porGrupo =
      filtroGrupo === ""
        ? true
        : filtroGrupo === "0"
        ? p.grupo_id === null
        : String(p.grupo_id) === filtroGrupo;
    const porTexto = norm(`${p.nombre} ${p.nombre_comun ?? ""}`).includes(norm(busqueda));
    return porGrupo && porTexto;
  });

  return (
    <div>
      {/* Abajo va lo de diario; lo de uso ocasional está en "Más" */}
      <BarraNav
        activo={EN_MAS.some((x) => x.id === tab) ? "mas" : tab}
        alElegir={(id) => cambiarTab(id as Tab)}
        botones={[
          { id: "informes", texto: "Informes", icono: "informes" },
          { id: "programa", texto: "Programa", icono: "programa" },
          { id: "pubs", texto: "Publicadores", icono: "publicadores" },
          { id: "mias", texto: "Mías", icono: "mias" },
          { id: "mas", texto: "Más", icono: "mas" },
        ]}
      />
      {EN_MAS.some((x) => x.id === tab) && (
        <button className="nav-volver no-print" onClick={() => cambiarTab("mas")}>
          ‹ Más
        </button>
      )}
      {tab === "mas" && (
        <div>
          <h2 className="mas-titulo">Más</h2>
          <p className="inf-sub" style={{ marginBottom: 12 }}>Formularios y ajustes</p>
          {EN_MAS.map((x) => (
            <button key={x.id} className="mas-item" onClick={() => cambiarTab(x.id)}>
              <Icono nombre={x.icono} />
              <span>
                <b>{x.texto}</b>
                <small>{x.detalle}</small>
              </span>
              <i>›</i>
            </button>
          ))}
        </div>
      )}

      {msg && <div className="aviso-adm">{msg}</div>}

      <Suspense fallback={<p className="sin-datos">Cargando...</p>}>
      {tab === "informes" && <Informes esAdmin />}
         {tab === "mensual" && <Congregacion />}
   {tab === "asistencia" && <Asistencia esAdmin />}
      {tab === "tarjetas" && <Tarjetas />}

            {tab === "s10" && <S10 />}
      {tab === "programa" && <Programa />}
      {tab === "cuentas" && <Cuentas pubs={pubs} grupos={grupos} />}
      {tab === "mias" && <MisAsignaciones />}
      {tab === "animaciones" && <VistaAnimaciones />}
      </Suspense>

      {tab === "grupos" && (
        <>
          <div className="card">
            <h3>Nuevo grupo</h3>
            <input
              className="campo"
              placeholder="Nombre del grupo"
              value={nuevoGrupo}
              onChange={(e) => setNuevoGrupo(e.target.value)}
            />
            <button className="btn btn-bl" onClick={agregarGrupo}>
              Agregar grupo
            </button>
          </div>
          <div className="card">
            <h3>Grupos ({grupos.length})</h3>
            {grupos.map((g) => (
              <div key={g.id} className="item">
                <div>
                  <div className="nom">{g.nombre}</div>
                  <div className="det">
                    {pubs.filter((p) => p.grupo_id === g.id).length} publicadores
                  </div>
                </div>
                <div className="acciones" style={{ marginTop: 0 }}>
                  <button className="btn-mini" onClick={() => renombrarGrupo(g)}>
                    Renombrar
                  </button>
                  <button className="btn-mini pel" onClick={() => borrarGrupo(g)}>
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "pubs" && (
        <>
          {!mostrarForm && (
            <button className="btn btn-bl" style={{ marginBottom: 14 }} onClick={nuevoPub}>
              + Nuevo publicador
            </button>
          )}

          {mostrarForm && (
            <div className="card">
              <h3>{editId ? "Editar publicador" : "Nuevo publicador"}</h3>
              <label className="et">Nombre completo</label>
              <input
                className="campo"
                value={f.nombre}
                onChange={(e) => setF({ ...f, nombre: e.target.value })}
              />
              <label className="et">Nombre común (como aparece en la encuesta)</label>
              <input
                className="campo"
                placeholder="APELLIDO NOMBRE"
                value={f.nombre_comun}
                onChange={(e) => setF({ ...f, nombre_comun: e.target.value })}
              />
              <div className="grid2">
                <div>
                  <label className="et">Sexo</label>
                  <select
                    className="campo"
                    value={f.sexo}
                    onChange={(e) => setF({ ...f, sexo: e.target.value })}
                  >
                    <option value="">—</option>
                    <option value="hombre">Hombre</option>
                    <option value="mujer">Mujer</option>
                  </select>
                </div>
                <div>
                  <label className="et">Clase</label>
                  <select
                    className="campo"
                    value={f.clase}
                    onChange={(e) => setF({ ...f, clase: e.target.value })}
                  >
                    <option value="otras ovejas">Otras ovejas</option>
                    <option value="ungido">Ungido</option>
                  </select>
                </div>
                <div>
                  <label className="et">Nacimiento</label>
                  <input
                    className="campo"
                    type="date"
                    value={f.fecha_nacimiento}
                    onChange={(e) => setF({ ...f, fecha_nacimiento: e.target.value })}
                  />
                </div>
                <div>
                  <label className="et">Bautismo</label>
                  <input
                    className="campo"
                    type="date"
                    value={f.fecha_bautismo}
                    onChange={(e) => setF({ ...f, fecha_bautismo: e.target.value })}
                  />
                </div>
              </div>
              <label className="et">Grupo</label>
              <select
                className="campo"
                value={f.grupo_id}
                onChange={(e) => setF({ ...f, grupo_id: e.target.value })}
              >
                <option value="">Sin grupo</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre}
                  </option>
                ))}
              </select>
              <div className="grid2">
                <div>
                  <label className="et">Nombramiento</label>
                  <select
                    className="campo"
                    value={f.privilegio}
                    onChange={(e) => setF({ ...f, privilegio: e.target.value })}
                  >
                    <option value="publicador">Publicador</option>
                    <option value="siervo ministerial">Siervo ministerial</option>
                    <option value="anciano">Anciano</option>
                  </select>
                </div>
                <div>
                  <label className="et">Precursorado</label>
                  <select
                    className="campo"
                    value={f.precursor}
                    onChange={(e) => setF({ ...f, precursor: e.target.value })}
                  >
                    <option value="ninguno">Ninguno</option>
                    <option value="regular">Regular</option>
                    <option value="especial">Especial</option>
                  </select>
                </div>
              </div>
              <div className="filas">
                <button className="btn" onClick={guardarPub}>
                  {editId ? "Guardar cambios" : "Agregar"}
                </button>
                <button className="btn btn-sec" onClick={cancelarForm}>
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <div className="filas">
              <input
                className="campo"
                placeholder="Buscar por nombre"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <select
                className="campo"
                value={filtroGrupo}
                onChange={(e) => setFiltroGrupo(e.target.value)}
              >
                <option value="">Todos los grupos</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre}
                  </option>
                ))}
                <option value="0">Sin grupo</option>
              </select>
            </div>
            <h3>
              Publicadores ({visibles.length}
              {visibles.length !== pubs.length ? ` de ${pubs.length}` : ""})
            </h3>
            {visibles.length === 0 && <div className="sin-datos">Sin resultados</div>}
            {visibles.map((p) => (
              <div key={p.id} className={`item ${p.activo ? "" : "off"}`}>
                <div>
                  <div className="nom">
                    {p.nombre_comun?.trim() || p.nombre}
                    {p.privilegio !== "publicador" && <span className="chip">{cap(p.privilegio)}</span>}
                    {p.precursor !== "ninguno" && (
                      <span className="chip">Prec. {p.precursor}</span>
                    )}
                  </div>
                  <div className="det">
                    {nombreGrupo(p.grupo_id)}
                    {!p.activo && " · Desactivado"}
                  </div>
                  <div className="acciones">
                    <button className="btn-mini" onClick={() => editarPub(p)}>
                      Editar
                    </button>
                    <button className="btn-mini" onClick={() => cambiarActivo(p)}>
                      {p.activo ? "Desactivar" : "Activar"}
                    </button>
                    <button className="btn-mini pel" onClick={() => borrarPub(p)}>
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}