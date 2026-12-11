import { useEffect, useState } from "react";
import { activarAvisos, apagarAvisos, avisoDePrueba, estadoAvisos } from "./notificaciones";
import type { EstadoAvisos } from "./notificaciones";

// Tarjeta para activar los recordatorios un día antes (va en Mis asignaciones)
export default function BotonAvisos() {
  const [estado, setEstado] = useState<EstadoAvisos | null>(null);
  const [msg, setMsg] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    estadoAvisos().then(setEstado).catch(() => setEstado("sin-soporte"));
  }, []);

  async function activar() {
    setOcupado(true);
    setMsg("");
    try {
      const error = await activarAvisos();
      if (error) setMsg(error);
      else await avisoDePrueba();
    } catch {
      setMsg("No se pudieron activar en este teléfono.");
    }
    setEstado(await estadoAvisos());
    setOcupado(false);
  }
  async function apagar() {
    setOcupado(true);
    await apagarAvisos().catch(() => {});
    setEstado(await estadoAvisos());
    setOcupado(false);
  }

  if (estado === null) return null;
  return (
    <div className="avisos">
      <div className="avisos-t">🔔 Recordatorios</div>
      {estado === "activadas" && (
        <>
          <p>Activados en este teléfono. Te llegará un aviso la tarde anterior a cada asignación.</p>
          <div className="acciones">
            <button className="btn-mini" onClick={() => avisoDePrueba()}>
              Ver un aviso de prueba
            </button>
            <button className="btn-mini" onClick={apagar} disabled={ocupado}>
              Desactivar
            </button>
          </div>
        </>
      )}
      {estado === "apagadas" && (
        <>
          <p>Recibe un aviso la tarde anterior a cada asignación.</p>
          <button className="btn" onClick={activar} disabled={ocupado}>
            {ocupado ? "Activando…" : "Activar notificaciones"}
          </button>
        </>
      )}
      {estado === "instalar-iphone" && (
        <p>
          En iPhone, primero agrega la app a la pantalla de inicio: en Safari toca <b>Compartir</b> y luego <b>Agregar a inicio</b>. Ábrela desde
          ese ícono y aquí podrás activar los avisos.
        </p>
      )}
      {estado === "bloqueadas" && <p>Las notificaciones están bloqueadas para esta app. Actívalas en los ajustes del teléfono y vuelve a entrar.</p>}
      {estado === "sin-soporte" && <p>Este navegador no permite notificaciones. Prueba con Chrome en Android, o con la app agregada a la pantalla de inicio en iPhone.</p>}
      {msg && <p style={{ color: "#a4262c", marginBottom: 0 }}>{msg}</p>}
    </div>
  );
}
