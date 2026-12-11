import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { nombreCorto } from "./util";
import { esCuentaDeTelefono, usuarioVisible } from "./cuenta";

type Cuenta = {
  id: string;
  correo: string;
  rol: string;
  grupo_id: number | null;
  edita_programa: boolean;
  publicador_id: number | null;
  nombre_registro?: string | null;
  registrado?: string | null;
};
type Pub = { id: number; nombre: string; nombre_comun: string | null; privilegio: string; activo: boolean };
type Grupo = { id: number; nombre: string };

const esNombrado = (p: Pub) => ["anciano", "siervo ministerial"].includes((p.privilegio ?? "").toLowerCase());

// Solo administrador: dice a qué publicador corresponde cada cuenta. Una cuenta ligada ve el programa y
// sus asignaciones; las que se registran con el enlace quedan pendientes hasta que se ligan aquí.
export default function Cuentas({ pubs, grupos }: { pubs: Pub[]; grupos: Grupo[] }) {
  const [cuentas, setCuentas] = useState<Cuenta[] | null>(null);
  const [msg, setMsg] = useState("");
  const [codigo, setCodigo] = useState("");
  const [codigoGuardado, setCodigoGuardado] = useState("");

  async function cargar() {
    const { data, error } = await supabase.rpc("cuentas_lista");
    if (error) setMsg("No se pudo leer la lista de cuentas. ¿Ya corriste el SQL de las cuentas? (" + error.message + ")");
    setCuentas((data ?? []) as Cuenta[]);
  }
  useEffect(() => {
    cargar();
    supabase
      .from("ajustes_app")
      .select("valor")
      .eq("clave", "registro_codigo")
      .maybeSingle()
      .then(({ data }) => {
        setCodigo(data?.valor ?? "");
        setCodigoGuardado(data?.valor ?? "");
      });
  }, []);

  const orden = (a: Pub, b: Pub) => nombreCorto(a).localeCompare(nombreCorto(b), "es");
  const activos = pubs.filter((p) => p.activo);
  const nombrados = activos.filter(esNombrado).sort(orden);
  const otros = activos.filter((p) => !esNombrado(p)).sort(orden);
  const nombreGrupo = (id: number | null) => grupos.find((g) => g.id === id)?.nombre ?? "";
  const repetido = (c: Cuenta) => c.publicador_id !== null && (cuentas ?? []).some((x) => x.id !== c.id && x.publicador_id === c.publicador_id);
  const pendiente = (c: Cuenta) => c.rol === "publicador" && c.publicador_id === null;

  async function ligar(c: Cuenta, valor: string) {
    const id = valor ? Number(valor) : null;
    const antes = cuentas;
    setCuentas((cuentas ?? []).map((x) => (x.id === c.id ? { ...x, publicador_id: id } : x)));
    const { error } = await supabase.rpc("ligar_cuenta", { p_usuario: c.id, p_publicador: id });
    if (error) {
      setCuentas(antes);
      setMsg("No se pudo guardar: " + error.message);
    } else setMsg("Guardado");
  }

  async function borrar(c: Cuenta) {
    if (!confirm(`¿Borrar la cuenta de ${c.nombre_registro || usuarioVisible(c.correo)}? No se puede deshacer; tendría que registrarse otra vez.`)) return;
    const { error } = await supabase.rpc("borrar_cuenta", { p_usuario: c.id });
    setMsg(error ? "No se pudo borrar: " + error.message : "Cuenta borrada");
    if (!error) cargar();
  }

  async function cambiarClave(c: Cuenta) {
    const nueva = prompt("Contraseña nueva (mínimo 6 caracteres):");
    if (!nueva) return;
    if (nueva.length < 6) return setMsg("La contraseña debe tener al menos 6 caracteres.");
    const { error } = await supabase.rpc("cambiar_clave_cuenta", { p_usuario: c.id, p_clave: nueva });
    setMsg(error ? "No se pudo cambiar: " + error.message : "Contraseña cambiada");
  }

  async function guardarCodigo() {
    const valor = codigo.trim();
    const { error } = await supabase.from("ajustes_app").upsert({ clave: "registro_codigo", valor }, { onConflict: "clave" });
    if (error) return setMsg("No se pudo guardar el código. ¿Ya corriste el SQL del registro? (" + error.message + ")");
    setCodigoGuardado(valor);
    setMsg(valor ? "Código guardado. El enlace anterior deja de servir." : "Registro cerrado: sin código nadie puede registrarse.");
  }
  const enlace = codigoGuardado ? `${window.location.origin}/registro?c=${encodeURIComponent(codigoGuardado)}` : "";
  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(enlace);
      setMsg("Enlace copiado");
    } catch {
      setMsg("No se pudo copiar; mantén presionado el enlace para copiarlo.");
    }
  }

  if (cuentas === null) return <p className="sin-datos">Cargando...</p>;
  const sinLigar = cuentas.filter((c) => c.publicador_id === null).length;
  // primero las que esperan activación
  const lista = [...cuentas].sort((a, b) => Number(pendiente(b)) - Number(pendiente(a)));

  return (
    <>
      <div className="card">
        <h3>Enlace de registro</h3>
        <p className="det">
          Quien abre el enlace crea su cuenta con teléfono y contraseña. Queda pendiente y no ve nada hasta que la ligas aquí abajo. Si
          borras el código, nadie más puede registrarse.
        </p>
        <label className="et" htmlFor="codigo-registro">
          Código (una palabra que solo tenga la congregación)
        </label>
        <input id="codigo-registro" className="campo" value={codigo} maxLength={40} autoCapitalize="none" onChange={(e) => setCodigo(e.target.value.replace(/\s/g, ""))} />
        <button className="btn-mini" onClick={guardarCodigo}>
          Guardar código
        </button>
        {enlace && (
          <>
            <p className="det" style={{ wordBreak: "break-all", margin: "10px 0 6px" }}>{enlace}</p>
            <button className="btn-mini" onClick={copiarEnlace}>
              Copiar enlace
            </button>
          </>
        )}
      </div>

      <div className="card">
        <h3>Cuentas</h3>
        <p className="det">
          Elige a qué publicador corresponde cada cuenta. Se guarda al elegir.
          {cuentas.length > 0 && ` ${cuentas.length - sinLigar} de ${cuentas.length} ligadas.`}
        </p>
        {msg && <p>{msg}</p>}
        {lista.map((c) => {
          const actual = pubs.find((p) => p.id === c.publicador_id);
          return (
            <div className="item" key={c.id} style={{ display: "block" }}>
              <div className="nom" style={{ wordBreak: "break-all" }}>
                {c.nombre_registro || usuarioVisible(c.correo)}
                {pendiente(c) && <span className="chip">Pendiente</span>}
              </div>
              <div className="det">
                {c.nombre_registro ? `${esCuentaDeTelefono(c.correo) ? "Tel. " : ""}${usuarioVisible(c.correo)} · ` : ""}
                {c.rol}
                {nombreGrupo(c.grupo_id) ? ` · ${nombreGrupo(c.grupo_id)}` : ""}
                {c.edita_programa ? " · edita el programa" : ""}
              </div>
              <select
                className="campo"
                style={{ marginTop: 6 }}
                aria-label={`Publicador de ${c.nombre_registro || usuarioVisible(c.correo)}`}
                value={c.publicador_id ?? ""}
                onChange={(e) => ligar(c, e.target.value)}
              >
                <option value="">Sin ligar</option>
                {actual && !actual.activo && <option value={actual.id}>{nombreCorto(actual)} (inactivo)</option>}
                <optgroup label="Ancianos y siervos ministeriales">
                  {nombrados.map((p) => (
                    <option key={p.id} value={p.id}>
                      {nombreCorto(p)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Otros publicadores">
                  {otros.map((p) => (
                    <option key={p.id} value={p.id}>
                      {nombreCorto(p)}
                    </option>
                  ))}
                </optgroup>
              </select>
              {repetido(c) && <div className="det" style={{ color: "#a4262c" }}>Este publicador también está ligado a otra cuenta.</div>}
              {c.rol === "publicador" && (
                <div className="acciones" style={{ marginTop: 4 }}>
                  <button className="btn-mini" onClick={() => cambiarClave(c)}>
                    Cambiar contraseña
                  </button>
                  <button className="btn-mini pel" onClick={() => borrar(c)}>
                    Borrar cuenta
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {cuentas.length === 0 && !msg && <p className="sin-datos">No hay cuentas.</p>}
      </div>
    </>
  );
}
