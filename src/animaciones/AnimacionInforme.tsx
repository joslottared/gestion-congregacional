import { useMemo } from "react";
import "./animaciones.css";
import { CITAS, RETRASO, TEXTOS, escenaSvg } from "./escenas";

export type TipoInforme = "publicador" | "regular" | "auxiliar" | "visita";

// Animación a pantalla completa al enviar el informe en la encuesta.
// A todos les sale una al azar (1, 2, 3 o 5); solo cambia el mensaje según el tipo.
// La 4 (Escuela) sale únicamente a quienes fueron a la Escuela del Servicio de Precursor ese mes.
export default function AnimacionInforme({
  tipo,
  sexo,
  escuela = false,
  escena: fija,
  enMarco = false,
  alListo,
}: {
  tipo: TipoInforme;
  sexo: "h" | "m";
  escuela?: boolean;
  escena?: number; // para la vista previa del administrador
  enMarco?: boolean; // dentro de un marco de teléfono, en lugar de pantalla completa
  alListo?: () => void;
}) {
  const escena = useMemo(() => fija ?? (escuela ? 4 : [1, 2, 3, 5][Math.floor(Math.random() * 4)]), [fija, escuela]);
  const [titulo, mensaje] = TEXTOS(sexo)[escuela || escena === 4 ? "clases" : tipo];
  const [cita, referencia] = CITAS[escena as keyof typeof CITAS];
  return (
    <div className={enMarco ? "anim anim-marco" : "anim"} role="dialog" aria-label={titulo}>
      {/* dibujo hecho con código propio (escenas.ts), sin datos de la persona */}
      <div className="anim-escena" dangerouslySetInnerHTML={{ __html: escenaSvg(escena, sexo) }} />
      <div className="anim-pie">
        <div className="anim-tarjeta" style={{ animationDelay: `${RETRASO[escena as keyof typeof RETRASO]}s` }}>
          <b>{titulo}</b>
          <div className="anim-cita">
            {cita}
            <span>{referencia}</span>
          </div>
          {mensaje && <p>{mensaje}</p>}
          <button onClick={alListo}>Listo</button>
        </div>
      </div>
    </div>
  );
}
