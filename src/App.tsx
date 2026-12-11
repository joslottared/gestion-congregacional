import { Suspense, lazy, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
const Admin = lazy(() => import("./Admin"));
import Informes from "./Informes";
const Encuesta = lazy(() => import("./Encuesta"));
const Asistencia = lazy(() => import("./Asistencia"));
const Programa = lazy(() => import("./Programa"));
const MisAsignaciones = lazy(() => import("./MisAsignaciones"));
const Registro = lazy(() => import("./Registro"));
import { correoParaEntrar } from "./cuenta";
import BarraNav from "./BarraNav";
export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [rol, setRol] = useState("");
  const [editaPrograma, setEditaPrograma] = useState(false);
  const [ligada, setLigada] = useState(false); // la cuenta está ligada a un publicador
  const [vista, setVista] = useState<"informes" | "asistencia" | "programa" | "mias">("informes");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setRol("");
      return;
    }
    supabase
      .from("usuarios")
      .select("rol, edita_programa, publicador_id")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => {
        setRol(data?.rol ?? "sin rol");
        setEditaPrograma(!!data?.edita_programa);
        setLigada(data?.publicador_id != null);
        // cada rol abre en su primera pestaña
        if (data?.rol !== rol) setVista(data?.rol === "asistencia" ? "asistencia" : data?.rol === "publicador" ? "programa" : "informes");
      });
  }, [session]);

  async function entrar() {
    setError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: correoParaEntrar(correo),
      password: clave,
    });
    if (error) setError("Usuario o contraseña incorrectos");
  }

  const cargandoPagina = <p className="sin-datos">Cargando...</p>;
  if (window.location.pathname === "/encuesta")
    return (
      <Suspense fallback={cargandoPagina}>
        <Encuesta />
      </Suspense>
    );

  if (window.location.pathname === "/registro")
    return (
      <Suspense fallback={cargandoPagina}>
        <Registro />
      </Suspense>
    );

  if (cargando) return <p className="sin-datos">Cargando...</p>;

  if (!session) {
    return (
      <div className="login-wrap">
        <div className="login">
          <h1>GESTIÓN CONGREGACIONAL</h1>
          <input
            className="campo"
            type="text"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="username"
            placeholder="Correo o teléfono"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
          <input
            className="campo"
            type="password"
            placeholder="Contraseña"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && entrar()}
          />
          <button className="btn btn-bl" onClick={entrar}>
            Entrar
          </button>
          {error && <p style={{ color: "#a4262c", marginBottom: 0 }}>{error}</p>}
        </div>
      </div>
    );
  }

  const etiquetaRol =
  rol === "administrador"
    ? "Administrador"
    : rol === "anciano"
    ? "Ancianos y siervos ministeriales"
    : rol === "asistencia"
    ? "Registro de asistencia"
    : rol === "publicador"
    ? "Publicador"
    : "";

  return (
    <>
      <div className="app-bar">
        <div>
          <b>GESTIÓN CONGREGACIONAL</b>
          <small>{etiquetaRol}</small>
        </div>
        <button onClick={() => supabase.auth.signOut()}>Salir</button>
      </div>
      <div className="app-main">
        <Suspense fallback={cargandoPagina}>
        {rol === "administrador" ? (
          <Admin />
        ) : rol === "anciano" ? (
          <>
            <BarraNav
              activo={vista}
              alElegir={(id) => setVista(id as typeof vista)}
              botones={[
                { id: "informes", texto: "Informes", icono: "informes" },
                { id: "programa", texto: "Programa", icono: "programa" },
                { id: "mias", texto: "Mis asignaciones", icono: "mias" },
              ]}
            />
            {vista === "informes" ? <Informes esAdmin={false} /> : vista === "programa" ? <Programa soloLectura={!editaPrograma} /> : <MisAsignaciones />}
          </>
        ) : rol === "asistencia" && !ligada ? (
          <Asistencia esAdmin={false} />
        ) : (rol === "asistencia" || rol === "publicador") && ligada ? (
          // toda cuenta ligada a un publicador ve el programa de la semana y sus asignaciones
          <>
            <BarraNav
              activo={vista}
              alElegir={(id) => setVista(id as typeof vista)}
              botones={[
                ...(rol === "asistencia" ? [{ id: "asistencia", texto: "Asistencia", icono: "asistencia" }] : []),
                { id: "programa", texto: "Programa", icono: "programa" },
                { id: "mias", texto: "Mis asignaciones", icono: "mias" },
              ]}
            />
            {vista === "asistencia" && rol === "asistencia" ? (
              <Asistencia esAdmin={false} />
            ) : vista === "mias" ? (
              <MisAsignaciones />
            ) : (
              <Programa soloLectura soloEstaSemana />
            )}
          </>
        ) : rol === "publicador" ? (
          <div className="card">
            <h3>Tu cuenta está registrada</h3>
            <p style={{ marginBottom: 0 }}>Falta que un administrador la active. Cuando lo haga, aquí verás el programa de la semana y tus asignaciones.</p>
          </div>
        ) : (
          <p className="sin-datos">
            {rol === "" ? "Cargando..." : "Tu cuenta no tiene un rol asignado. Avisa al administrador."}
          </p>
        )}
        </Suspense>
      </div>
    </>
  );
}