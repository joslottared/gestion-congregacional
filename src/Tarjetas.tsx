import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { norm, nombreCorto, pad } from "./util";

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
};
type Inf = {
  publicador_id: number;
  mes: string;
  participo: boolean;
  cursos: number;
  horas: number;
  precursor_auxiliar: boolean;
  comentarios: string | null;
};

const MESES = [
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
];

const fmt = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");

function anioActual() {
  const d = new Date();
  return d.getMonth() >= 8 ? d.getFullYear() + 1 : d.getFullYear();
}

// Los 12 meses (septiembre a agosto) de un año de servicio, como "2026-09-01"
function clavesMes(anio: number) {
  return MESES.map((_, k) => `${k < 4 ? anio - 1 : anio}-${pad(k < 4 ? 9 + k : k - 3)}-01`);
}

function Caja({ on, texto }: { on: boolean; texto: string }) {
  return (
    <span className="tj-op">
      <span className="cb">{on ? "✓" : ""}</span>
      {texto}
    </span>
  );
}

function TablaAnio({ anio, infs, conNotas }: { anio: number; infs: Inf[]; conNotas: boolean }) {
  const claves = clavesMes(anio);
  const delAnio = infs.filter((i) => claves.includes(i.mes));
  const totalHoras = delAnio.reduce((s, i) => s + i.horas, 0);

  return (
    <>
      <p className="tj-anio">
        <b>Año de servicio:</b> {anio}
      </p>
      <div className="tabla-sc">
        <table className="tj-tabla">
          <thead>
            <tr>
              <th></th>
              <th>Participación en el ministerio</th>
              <th>Cursos bíblicos</th>
              <th>Precursor auxiliar</th>
              <th>Horas (precursores o misioneros)</th>
              <th>Notas</th>
            </tr>
          </thead>
          <tbody>
            {MESES.map((m, k) => {
              const i = delAnio.find((x) => x.mes === claves[k]);
              return (
                <tr key={m}>
                  <td className="izq">{m}</td>
                  <td>{i?.participo ? "✓" : ""}</td>
                  <td>{i && i.cursos > 0 ? i.cursos : ""}</td>
                  <td>{i?.precursor_auxiliar ? "✓" : ""}</td>
                  <td>{i && i.horas > 0 ? i.horas : ""}</td>
                  <td className="izq notas">{conNotas ? i?.comentarios : ""}</td>
                </tr>
              );
            })}
            <tr>
              <td className="izq">
                <b>Total</b>
              </td>
              <td></td>
              <td></td>
              <td></td>
              <td>
                <b>{totalHoras > 0 ? totalHoras : ""}</b>
              </td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

function Tarjeta({
  p,
  infs,
  anio,
  grupo,
  conNotas,
}: {
  p: Pub;
  infs: Inf[];
  anio: number;
  grupo: string;
  conNotas: boolean;
}) {
  return (
    <div className="tarjeta-hoja">
      <div className="tj-grupo">{grupo}</div>
      <h2 className="tj-titulo">REGISTRO DE PUBLICADOR DE LA CONGREGACIÓN</h2>
      <div className="tj-linea">
        <b>Nombre:</b> <span className="tj-val">{p.nombre}</span>
      </div>
      <div className="tj-dos">
        <div className="tj-linea">
          <b>Fecha de nacimiento:</b> <span className="tj-val">{fmt(p.fecha_nacimiento)}</span>
        </div>
        <div className="tj-linea">
          <Caja on={p.sexo === "hombre"} texto="Hombre" />
          <Caja on={p.sexo === "mujer"} texto="Mujer" />
        </div>
      </div>
      <div className="tj-dos">
        <div className="tj-linea">
          <b>Fecha de bautismo:</b> <span className="tj-val">{fmt(p.fecha_bautismo)}</span>
        </div>
        <div className="tj-linea">
          <Caja on={p.otras_ovejas} texto="Otras ovejas" />
          <Caja on={!p.otras_ovejas} texto="Ungido" />
        </div>
      </div>
      <div className="tj-linea">
        <Caja on={p.privilegio === "anciano"} texto="Anciano" />
        <Caja on={p.privilegio === "siervo ministerial"} texto="Siervo ministerial" />
        <Caja on={p.precursor === "regular"} texto="Precursor regular" />
        <Caja on={p.precursor === "especial"} texto="Precursor especial" />
      </div>
      <TablaAnio anio={anio} infs={infs} conNotas={conNotas} />
    </div>
  );
}

export default function Tarjetas() {
  const actual = anioActual();
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [pubs, setPubs] = useState<Pub[]>([]);
  const [verActual, setVerActual] = useState(true);
  const [verAnterior, setVerAnterior] = useState(false);
  const [filtroGrupo, setFiltroGrupo] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [conNotas, setConNotas] = useState(false);
  const [vista, setVista] = useState<Pub[] | null>(null);
  const [infs, setInfs] = useState<Record<number, Inf[]>>({});
  const [cargandoVista, setCargandoVista] = useState(false);

  useEffect(() => {
    async function cargar() {
      const g = await supabase.from("grupos").select("id,nombre").order("nombre");
      const p = await supabase
        .from("publicadores")
        .select(
          "id,nombre,nombre_comun,sexo,otras_ovejas,fecha_nacimiento,fecha_bautismo,grupo_id,privilegio,precursor"
        )
        .order("nombre");
      setGrupos(g.data ?? []);
      setPubs(p.data ?? []);
    }
    cargar();
  }, []);

  const anios = [verActual && actual, verAnterior && actual - 1].filter(Boolean) as number[];
  const nombreGrupo = (id: number | null) => grupos.find((g) => g.id === id)?.nombre ?? "Sin grupo";
  const ordenGrupo = (p: Pub) => {
    const i = grupos.findIndex((g) => g.id === p.grupo_id);
    return i === -1 ? 999 : i;
  };

  const lista = pubs.filter((p) => {
    const porGrupo =
      filtroGrupo === ""
        ? true
        : filtroGrupo === "0"
        ? p.grupo_id === null
        : String(p.grupo_id) === filtroGrupo;
    return porGrupo && norm(`${p.nombre} ${p.nombre_comun ?? ""}`).includes(norm(busqueda));
  });

  async function abrir(seleccion: Pub[]) {
    setCargandoVista(true);
    const ordenada = [...seleccion].sort(
      (a, b) => ordenGrupo(a) - ordenGrupo(b) || nombreCorto(a).localeCompare(nombreCorto(b), "es")
    );
    const ids = ordenada.map((p) => p.id);
    const desde = clavesMes(Math.min(...anios))[0];
    const hasta = clavesMes(Math.max(...anios))[11];
    const mapa: Record<number, Inf[]> = {};
    for (let k = 0; k < ids.length; k += 30) {
      const { data } = await supabase
        .from("informes")
        .select("publicador_id,mes,participo,cursos,horas,precursor_auxiliar,comentarios")
        .in("publicador_id", ids.slice(k, k + 30))
        .gte("mes", desde)
        .lte("mes", hasta);
      ((data ?? []) as Inf[]).forEach((i) => {
        (mapa[i.publicador_id] ??= []).push(i);
      });
    }
    setInfs(mapa);
    setVista(ordenada);
    setCargandoVista(false);
    window.scrollTo(0, 0);
  }

  if (vista) {
    return (
      <div className="tj">
        <div className="tj-bar no-print">
          <button className="btn btn-sec" onClick={() => setVista(null)}>
            ← Volver
          </button>
          <button className="btn" onClick={() => window.print()}>
            Imprimir o guardar PDF
          </button>
        </div>
        <p className="inf-sub no-print" style={{ marginBottom: 12 }}>
          {vista.length} {vista.length === 1 ? "tarjeta" : "tarjetas"} · Año de servicio{" "}
          {anios.join(" y ")}. En la ventana de impresión elige “Guardar como PDF”.
        </p>
        {vista.flatMap((p) =>
          anios.map((anio) => (
            <Tarjeta
              key={`${p.id}-${anio}`}
              p={p}
              infs={infs[p.id] ?? []}
              anio={anio}
              grupo={nombreGrupo(p.grupo_id)}
              conNotas={conNotas}
            />
          ))
        )}
      </div>
    );
  }

  const check = { width: 22, height: 22 };
  const filaCheck = { display: "flex", gap: 10, alignItems: "center", marginBottom: 10, fontSize: 15 };

  return (
    <div className="inf no-print">
      <div className="inf-top">
        <div>
          <h2>Tarjetas de publicador</h2>
          <p className="inf-sub">Registro S-21</p>
        </div>
      </div>

      <div className="card">
        <label className="et">Años de servicio a imprimir</label>
        <label style={filaCheck}>
          <input type="checkbox" style={check} checked={verActual} onChange={(e) => setVerActual(e.target.checked)} />
          {actual} (sep {actual - 1} – ago {actual})
        </label>
        <label style={filaCheck}>
          <input type="checkbox" style={check} checked={verAnterior} onChange={(e) => setVerAnterior(e.target.checked)} />
          {actual - 1} (sep {actual - 2} – ago {actual - 1})
        </label>
        <label className="et">Grupo</label>
        <select className="campo" value={filtroGrupo} onChange={(e) => setFiltroGrupo(e.target.value)}>
          <option value="">Todos los grupos</option>
          {grupos.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nombre}
            </option>
          ))}
          <option value="0">Sin grupo</option>
        </select>
        <label style={filaCheck}>
          <input type="checkbox" style={check} checked={conNotas} onChange={(e) => setConNotas(e.target.checked)} />
          Incluir los comentarios del informe en la columna Notas
        </label>
        <button
          className="btn btn-bl"
          disabled={cargandoVista || lista.length === 0 || anios.length === 0}
          onClick={() => abrir(lista)}
        >
          {cargandoVista
            ? "Preparando..."
            : `Todas las tarjetas${filtroGrupo === "" ? "" : " del grupo"} (${lista.length})`}
        </button>
        <div className="det" style={{ marginTop: 8 }}>
          Salen en un solo archivo, ordenadas por grupo y luego por nombre.
        </div>
      </div>

      <div className="card">
        <input
          className="campo"
          placeholder="Buscar un publicador"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        {lista.length === 0 && <div className="sin-datos">Sin resultados</div>}
        {lista.map((p) => (
          <div key={p.id} className="item">
            <div>
              <div className="nom">{nombreCorto(p)}</div>
              <div className="det">{nombreGrupo(p.grupo_id)}</div>
            </div>
            <button className="btn-mini" disabled={cargandoVista || anios.length === 0} onClick={() => abrir([p])}>
              Tarjeta
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}