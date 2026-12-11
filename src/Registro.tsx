import { useState } from "react";
import { supabase } from "./supabase";
import { correoDeTelefono, soloDigitos } from "./cuenta";

const MENSAJE: Record<string, string> = {
  codigo_invalido: "Este enlace de registro no es válido o ya no está activo. Pide el enlace actual a un administrador.",
  datos_invalidos: "Revisa los datos: nombre completo, teléfono de 8 a 15 dígitos y contraseña de al menos 6 caracteres.",
  ya_existe: "Ya hay una cuenta con ese teléfono. Entra con tu teléfono y tu contraseña; si la olvidaste, avisa a un administrador.",
  lleno: "Hay muchas cuentas esperando activación. Avisa a un administrador e inténtalo más tarde.",
};

// Página pública /registro?c=CODIGO: crea una cuenta de publicador que queda pendiente
// hasta que un administrador la liga con su nombre.
export default function Registro() {
  const codigo = new URLSearchParams(window.location.search).get("c") ?? "";
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [listo, setListo] = useState(false);

  async function registrar() {
    setMsg("");
    if (nombre.trim().length < 3) return setMsg("Escribe tu nombre completo.");
    if (soloDigitos(telefono).length < 8) return setMsg("Escribe tu teléfono, solo números.");
    if (clave.length < 6) return setMsg("La contraseña debe tener al menos 6 caracteres.");
    if (clave !== clave2) return setMsg("Las dos contraseñas no son iguales.");
    setOcupado(true);
    const { data, error } = await supabase.rpc("registrar_publicador", {
      p_nombre: nombre.trim(),
      p_telefono: soloDigitos(telefono),
      p_clave: clave,
      p_codigo: codigo,
    });
    if (error || data !== "ok") {
      setOcupado(false);
      setMsg(MENSAJE[String(data)] ?? "No se pudo crear la cuenta. Inténtalo más tarde o avisa a un administrador.");
      return;
    }
    // entra de una vez; si no se puede, basta con entrar después desde la pantalla de inicio
    await supabase.auth.signInWithPassword({ email: correoDeTelefono(telefono), password: clave });
    setOcupado(false);
    setListo(true);
  }

  return (
    <div className="login-wrap">
      <div className="login">
        <h1>GESTIÓN CONGREGACIONAL</h1>
        <p className="sub">Registro</p>
        {listo ? (
          <>
            <p>
              <b>Tu cuenta quedó registrada.</b>
            </p>
            <p>Falta que un administrador la active. Después podrás ver el programa de la semana y tus asignaciones.</p>
            <p>Para entrar usa tu teléfono y tu contraseña.</p>
            <a className="btn btn-bl" href="/" style={{ display: "block", textAlign: "center", textDecoration: "none" }}>
              Ir a la app
            </a>
          </>
        ) : !codigo ? (
          <p>Para registrarte necesitas el enlace que te mandó un administrador.</p>
        ) : (
          <>
            <input className="campo" placeholder="Nombre completo" value={nombre} maxLength={80} autoComplete="name" onChange={(e) => setNombre(e.target.value)} />
            <input
              className="campo"
              placeholder="Teléfono (solo números)"
              inputMode="numeric"
              autoComplete="tel"
              value={telefono}
              maxLength={15}
              onChange={(e) => setTelefono(soloDigitos(e.target.value))}
            />
            <input className="campo" type="password" placeholder="Contraseña (mínimo 6)" autoComplete="new-password" value={clave} maxLength={72} onChange={(e) => setClave(e.target.value)} />
            <input className="campo" type="password" placeholder="Repite la contraseña" autoComplete="new-password" value={clave2} maxLength={72} onChange={(e) => setClave2(e.target.value)} />
            <button className="btn btn-bl" onClick={registrar} disabled={ocupado}>
              {ocupado ? "Creando la cuenta…" : "Crear mi cuenta"}
            </button>
            {msg && <p style={{ color: "#a4262c", marginBottom: 0 }}>{msg}</p>}
          </>
        )}
      </div>
    </div>
  );
}
