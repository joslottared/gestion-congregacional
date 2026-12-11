// Barra de navegación fija al pie de la pantalla (como en las apps de celular).
import type { ReactNode } from "react";

const trazo = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONOS: Record<string, ReactNode> = {
  informes: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  programa: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  publicadores: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20c0-3.5 3.5-5.5 7-5.5s7 2 7 5.5M17 5a3.5 3.5 0 010 6.5M22 20c0-2.6-1.6-4.3-4-5" />
    </>
  ),
  mias: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </>
  ),
  asistencia: <path d="M4 12l5 5L20 6" />,
  estrella: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z" />,
  mapa: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  mas: (
    <>
      <circle cx="5" cy="12" r="1.3" />
      <circle cx="12" cy="12" r="1.3" />
      <circle cx="19" cy="12" r="1.3" />
    </>
  ),
  mensual: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" />,
  tarjetas: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 10h6M7 14h10" />
    </>
  ),
  s10: <path d="M4 20V4M4 20h16M8 16l4-5 3 3 5-7" />,
  grupos: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
    </>
  ),
  cuentas: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M16 7l3 3" />
    </>
  ),
};

export function Icono({ nombre }: { nombre: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...trazo}>
      {ICONOS[nombre]}
    </svg>
  );
}

export type BotonNav = { id: string; texto: string; icono: string };

export default function BarraNav({ botones, activo, alElegir }: { botones: BotonNav[]; activo: string; alElegir: (id: string) => void }) {
  return (
    <nav className="nav-abajo no-print" aria-label="Secciones">
      <div className="nav-abajo-in">
        {botones.map((b) => (
          <button
            key={b.id}
            className={b.id === activo ? "on" : ""}
            aria-current={b.id === activo ? "page" : undefined}
            onClick={() => {
              alElegir(b.id);
              window.scrollTo(0, 0);
            }}
          >
            <Icono nombre={b.icono} />
            <span>{b.texto}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
