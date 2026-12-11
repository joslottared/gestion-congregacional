import { useState } from "react";
import AnimacionInforme from "./AnimacionInforme";
import type { TipoInforme } from "./AnimacionInforme";

// Solo administrador: ver las animaciones del informe sin mandar uno de prueba
export default function VistaAnimaciones() {
  const [escena, setEscena] = useState(1);
  const [tipo, setTipo] = useState<TipoInforme>("publicador");
  const [sexo, setSexo] = useState<"h" | "m">("h");
  const [vuelta, setVuelta] = useState(0);
  const grupo = <T extends string | number>(et: string, ops: [T, string][], val: T, set: (v: T) => void) => (
    <div style={{ marginBottom: 12 }}>
      <div className="et">{et}</div>
      <div className="acciones" style={{ marginTop: 4 }}>
        {ops.map(([v, t]) => (
          <button key={String(v)} className={val === v ? "btn-mini on-mini" : "btn-mini"} onClick={() => set(v)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className="card">
      <h3>Animaciones del informe</h3>
      <p className="det">
        Así se ve la pantalla de gracias de la encuesta. A todos les sale una al azar (Toc, toc; Semilla; Territorio; Exhibidor) y cambia el
        mensaje según el tipo. La de la Escuela solo sale a quienes fueron ese mes.
      </p>
      {grupo<number>("Animación", [[1, "Toc, toc"], [2, "Semilla"], [3, "Territorio"], [4, "Escuela"], [5, "Exhibidor"]], escena, setEscena)}
      {grupo<TipoInforme>("Tipo", [["publicador", "Publicador"], ["regular", "Regular"], ["auxiliar", "Auxiliar"], ["visita", "Auxiliar, mes de la visita"]], tipo, setTipo)}
      {grupo<"h" | "m">("Quien informa", [["h", "Hermano"], ["m", "Hermana"]], sexo, setSexo)}
      <button className="btn-mini" style={{ marginBottom: 12 }} onClick={() => setVuelta(vuelta + 1)}>
        ↻ Repetir
      </button>
      <AnimacionInforme key={`${escena}-${tipo}-${sexo}-${vuelta}`} tipo={tipo} sexo={sexo} escena={escena} enMarco alListo={() => setVuelta(vuelta + 1)} />
    </div>
  );
}
