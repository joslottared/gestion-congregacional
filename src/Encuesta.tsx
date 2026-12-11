import { Suspense, lazy, useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { TipoInforme } from "./animaciones/AnimacionInforme";
// la animación de gracias solo se descarga al enviar el informe
const AnimacionInforme = lazy(() => import("./animaciones/AnimacionInforme"));

type P = { id: number; nombre_comun: string };

const borde = "1.5px solid #222";
const fila = { display: "grid", gridTemplateColumns: "1fr 96px", borderBottom: borde } as const;
const celdaTxt = { padding: "14px 12px", fontSize: 17, lineHeight: 1.3 } as const;
const celdaDer = {
  borderLeft: borde,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
const numero = {
  width: "100%",
  height: "100%",
  border: "none",
  background: "transparent",
  color: "#111",
  textAlign: "center",
  fontSize: 22,
} as const;
const linea = {
  width: "100%",
  fontSize: 18,
  padding: "10px 4px",
  border: "none",
  borderBottom: "1px dotted #222",
  background: "transparent",
  color: "#111",
  borderRadius: 0,
} as const;

export default function Encuesta() {
  const [lista, setLista] = useState<P[]>([]);
  const [mes, setMes] = useState("");
  const [id, setId] = useState("");
  const [participo, setParticipo] = useState(false);
  const [aux, setAux] = useState(false);
  const [cursos, setCursos] = useState("");
  const [horas, setHoras] = useState("");
  const [coment, setComent] = useState("");
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  // "código;sexo;escuela", p. ej. "ok_regular;m;" o "ok;h;escuela" (antes solo el código: también se acepta)
  const [resultado, setResultado] = useState("ok");

  useEffect(() => {
    supabase.rpc("lista_publicadores").then(({ data }) => setLista(data ?? []));
    supabase.rpc("mes_informe").then(({ data }) => {
      if (data) {
        const t = new Date(data + "T12:00:00").toLocaleDateString("es-MX", {
          month: "long",
          year: "numeric",
        });
        setMes(t.charAt(0).toUpperCase() + t.slice(1));
      }
    });
  }, []);

  const soloNumeros = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  async function enviar() {
    if (!id) {
      setMsg("Elige tu nombre");
      return;
    }
        if (aux && !(Number(horas) > 0)) {
      setMsg("Escribe tus horas como precursor auxiliar");
      return;
    }
    const c = Number(cursos) || 0;
    const h = Number(horas) || 0;
    setEnviando(true);
    setMsg("");
    const { data, error } = await supabase.rpc("enviar_informe", {
      p_id: Number(id),
      p_participo: participo || aux || c > 0 || h > 0,
      p_cursos: c,
      p_horas: h,
      p_aux: aux,
      p_comentarios: coment,
    });
    setEnviando(false);
    if (error) setMsg("No se pudo enviar. Intenta de nuevo.");
    else if (data === "ya_enviado")
      setMsg("Ya enviaste tu informe de este mes. Si hay un error, avisa a tu anciano.");
    else if (typeof data === "string" && data.startsWith("ok")) {
      setResultado(data);
      setListo(true);
    }
    else setMsg("No se pudo enviar.");
  }

  // Al tocar "Listo" la encuesta vuelve a empezar, lista para otro informe
  function reiniciar() {
    setId("");
    setParticipo(false);
    setAux(false);
    setCursos("");
    setHoras("");
    setComent("");
    setMsg("");
    setListo(false);
  }

  if (listo) {
    const [codigo, sx, esc] = resultado.split(";");
    const tipo: TipoInforme =
      codigo === "ok_regular" ? "regular" : codigo === "ok_auxiliar_visita" ? "visita" : codigo === "ok_auxiliar" ? "auxiliar" : "publicador";
    return (
      <Suspense
        fallback={
          <div style={{ maxWidth: 480, margin: "0 auto", padding: 16, textAlign: "center" }}>
            <h2>¡Gracias por enviar tu informe!</h2>
            <p>Tu informe de {mes} se envió.</p>
          </div>
        }
      >
        <AnimacionInforme tipo={tipo} sexo={sx === "m" ? "m" : "h"} escuela={esc === "escuela"} alListo={reiniciar} />
      </Suspense>
    );
  }

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <div style={{ background: "#fff", padding: "20px 16px", border: "1px solid #d5d8dd" }}>
        <h1 style={{ fontSize: 21, textAlign: "center", margin: "0 0 20px", letterSpacing: 0.5 }}>
          INFORME DE PREDICACIÓN
        </h1>

        <div style={{ display: "flex", alignItems: "end", gap: 8, marginBottom: 8 }}>
          <b style={{ fontSize: 18 }}>Nombre:</b>
          <select style={linea} value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Elige tu nombre</option>
            {lista.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre_comun}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "end", gap: 8, marginBottom: 20 }}>
          <b style={{ fontSize: 18 }}>Mes:</b>
          <div style={{ ...linea, minHeight: 44 }}>{mes}</div>
        </div>

        <div style={{ border: borde, marginBottom: 16 }}>
          <label style={fila}>
            <span style={celdaTxt}>
              Marque la casilla si participó en alguna faceta de la predicación durante el mes
            </span>
            <span style={celdaDer}>
              <input
                type="checkbox"
                checked={participo}
                onChange={(e) => setParticipo(e.target.checked)}
                style={{ width: 32, height: 32 }}
              />
            </span>
          </label>
          <div style={fila}>
            <span style={celdaTxt}>
              Número de <i>diferentes</i> cursos bíblicos dirigidos
            </span>
            <span style={celdaDer}>
              <input
                style={numero}
                inputMode="numeric"
                value={cursos}
                onChange={(e) => setCursos(soloNumeros(e.target.value))}
              />
            </span>
          </div>
                    <label style={fila}>
            <span style={celdaTxt}>Marque la casilla si fue precursor auxiliar este mes</span>
            <span style={celdaDer}>
              <input
                type="checkbox"
                checked={aux}
                onChange={(e) => setAux(e.target.checked)}
                style={{ width: 32, height: 32 }}
              />
            </span>
          </label>
          <div style={{ ...fila, borderBottom: "none" }}>
            <span style={celdaTxt}>
              Horas (para precursores auxiliares, regulares y especiales, o misioneros en el campo)
            </span>
            <span style={celdaDer}>
              <input
                style={numero}
                inputMode="numeric"
                value={horas}
                onChange={(e) => setHoras(soloNumeros(e.target.value))}
              />
            </span>
          </div>
        </div>

        <div style={{ border: borde, padding: 10, marginBottom: 6 }}>
          <b style={{ fontSize: 17 }}>Comentarios:</b>
          <textarea
            rows={3}
            maxLength={300}
            value={coment}
            onChange={(e) => setComent(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              marginTop: 6,
              fontSize: 17,
              border: "none",
              outline: "none",
              resize: "none",
              background: "transparent",
              color: "#111",
              fontFamily: "inherit",
            }}
          />
        </div>
        <small style={{ color: "#555" }}>
          Muchas gracias
        </small>

        <button
          onClick={enviar}
          disabled={enviando}
          style={{
            width: "100%",
            marginTop: 18,
            padding: 16,
            fontSize: 18,
            fontWeight: 700,
            background: "#1f3a5f",
            color: "#fff",
            border: "none",
            borderRadius: 8,
          }}
        >
          {enviando ? "Enviando..." : "Enviar informe"}
        </button>
        {msg && <p style={{ color: "#b00020", fontSize: 16 }}>{msg}</p>}
      </div>
    </div>
  );
}