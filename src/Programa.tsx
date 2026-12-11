import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties, ChangeEvent } from "react";
import { supabase } from "./supabase";
import type { SemanaProg } from "./programaEpub";
import { nombreCorto } from "./util";
import Salidas from "./Salidas";
import { BOSQUEJOS, CANCIONES, numeroBosquejo, numeroCancion, textoCancion } from "./catalogos";
import { AZUL, DIAS, DIA_HABITUAL, ORDEN_CAPITAN, llevaCapitan, seccionDe, NOMBRE_REUNION, ROLES_APOYO, fechaConDia, fechaLarga, sumarDias, grupoRotacion, lunesDeHoy, partesVisibles, temaDiscurso } from "./programaVista";
import type { Ajuste, Grupo, ParteGuardada, Reunion, Rotacion } from "./programaVista";

type Guardada = { semana: string; encabezado: string | null; color?: string | null; dia?: number | null };
type Pub = { id: number; nombre: string; nombre_comun: string | null; sexo: string | null; privilegio: string | null };
type Campo = "asignado_id" | "ayudante_id";
type Apoyo = { semana: string; rol: string; asignado_id: number | null };

// Fin de semana con visita del superintendente: no hay discurso público; va una intervención antes
// del estudio de La Atalaya (30 min, sin lector) y otra después. (El orden 102 era el "Resumen de
// La Atalaya" de antes: ya no se crea ni se muestra.)
const EXTRAS_VISITA = [
  { orden: 101, titulo: "Intervención 1", minutos: 30 as number | null, tipo: "publico" },
  { orden: 103, titulo: "Intervención 2", minutos: 30 as number | null, tipo: "publico" },
];

// Fin de semana: la canción inicial la elige el orador, así que se escribe a mano (orden 90, entre las partes del EPUB y las de la visita)
const CAPITAN = { orden: ORDEN_CAPITAN, titulo: "Capitán de servicio", minutos: null as number | null, tipo: "capitan" };
const CANCION_INICIAL = { orden: 90, titulo: "Canción inicial", minutos: null as number | null, tipo: "cancion_ini" };

// "9-15 de noviembre" o "30 de noviembre - 6 de diciembre"
const rango = (f: string) => {
  const a = new Date(f + "T12:00:00");
  const b = new Date(a);
  b.setDate(b.getDate() + 6);
  const mes = (d: Date) => d.toLocaleDateString("es", { month: "long" });
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}-${b.getDate()} de ${mes(a)}`
    : `${a.getDate()} de ${mes(a)} - ${b.getDate()} de ${mes(b)}`;
};
// soloEstaSemana: para las cuentas de publicador y de asistencia, que ven únicamente la semana actual
export default function Programa({ soloLectura = false, soloEstaSemana = false }: { soloLectura?: boolean; soloEstaSemana?: boolean }) {
  const [reunion, setReunion] = useState<Reunion>("entre_semana");
  const [nuevas, setNuevas] = useState<SemanaProg[]>([]);
  const [guardadas, setGuardadas] = useState<Guardada[]>([]);
  const [partes, setPartes] = useState<ParteGuardada[]>([]);
  const [pubs, setPubs] = useState<Pub[]>([]);
  const [hoja, setHoja] = useState<string | null>(null);
  const [apoyo, setApoyo] = useState<Apoyo[]>([]);
  const [ajustes, setAjustes] = useState<Ajuste[]>([]);
  const [rotacion, setRotacion] = useState<Rotacion[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [capitanServicio, setCapitanServicio] = useState(false);
  const [msg, setMsg] = useState("");
  // Día habitual de cada reunión (martes y domingo si no se ha cambiado)
  const [habitual, setHabitual] = useState<Record<Reunion, number>>(DIA_HABITUAL);
  useEffect(() => {
    supabase.rpc("capitan_servicio_activo").then(({ data, error }) => {
      if (!error) setCapitanServicio(Boolean(data));
    });
  }, []);

  useEffect(() => {
    supabase
      .from("programa_dias")
      .select("reunion, dia")
      .then(({ data }) => {
        const h = { ...DIA_HABITUAL };
        for (const x of (data ?? []) as { reunion: Reunion; dia: number }[]) h[x.reunion] = x.dia;
        setHabitual(h);
      });
  }, []);
  async function cambiarHabitual(dia: number) {
    const antes = habitual;
    setHabitual({ ...habitual, [reunion]: dia });
    const { error } = await supabase.from("programa_dias").upsert({ reunion, dia }, { onConflict: "reunion" });
    if (error) {
      setHabitual(antes);
      setMsg("No se pudo guardar el día: " + error.message);
    } else setMsg("");
  }
  // Día de una semana en particular (null = el habitual)
  async function cambiarDia(semana: string, dia: number | null) {
    const antes = guardadas;
    setGuardadas(guardadas.map((g) => (g.semana === semana ? { ...g, dia } : g)));
    const { error } = await supabase.from("programa_semanas").update({ dia }).eq("semana", semana).eq("reunion", reunion);
    if (error) {
      setGuardadas(antes);
      setMsg("No se pudo guardar el día: " + error.message);
    } else setMsg("");
  }
  const fechaDe = (s: Guardada) => sumarDias(s.semana, s.dia ?? habitual[reunion]);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    supabase.rpc("programa_publicadores").then(({ data }) => {
        const lista = (data ?? []) as Pub[];
        lista.sort((a, b) => nombreCorto(a).localeCompare(nombreCorto(b), "es"));
        setPubs(lista);
    });
  }, []);

  useEffect(() => {
    supabase.rpc("programa_grupos").then(({ data }) => {
      const g = (data ?? []) as Grupo[];
      g.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }));
      setGrupos(g);
    });
    supabase
      .from("programa_rotacion")
      .select("tipo, semana, grupo_id")
      .then(({ data }) => setRotacion((data ?? []) as Rotacion[]));
    supabase
      .from("programa_ajustes")
      .select("semana, cancelada, visita_sc, aseo_grupo, hospi_grupo")
      .then(({ data }) => setAjustes((data ?? []) as Ajuste[]));
  }, []);

  const ajusteDe = (semana: string): Ajuste =>
    ajustes.find((a) => a.semana === semana) ?? { semana, cancelada: false, visita_sc: false, aseo_grupo: null, hospi_grupo: null };
  async function ajustar(semana: string, cambios: Partial<Ajuste>) {
    const nuevo = { ...ajusteDe(semana), ...cambios };
    const antes = ajustes;
    setAjustes([...ajustes.filter((a) => a.semana !== semana), nuevo]);
    const { error } = await supabase.from("programa_ajustes").upsert(nuevo, { onConflict: "semana" });
    if (error) {
      setAjustes(antes);
      setMsg("No se pudo guardar: " + error.message);
    } else setMsg("");
  }
  const grupoAuto = (tipo: "aseo" | "hospitalidad", semana: string) => grupoRotacion(tipo, semana, rotacion, grupos, ajustes);
  const nombreGrupo = (id: number | null) => grupos.find((g) => g.id === id)?.nombre ?? "";
  const grupoDe = (tipo: "aseo" | "hospitalidad", semana: string) =>
    (tipo === "aseo" ? ajusteDe(semana).aseo_grupo : ajusteDe(semana).hospi_grupo) ?? grupoAuto(tipo, semana);
  const selectorGrupo = (tipo: "aseo" | "hospitalidad", semana: string, etiqueta: string) => {
    const efectivo = grupoDe(tipo, semana);
    if (soloLectura) return <div className="prog-ro">{nombreGrupo(efectivo) || "—"}</div>;
    const campo = tipo === "aseo" ? "aseo_grupo" : "hospi_grupo";
    const manual = tipo === "aseo" ? ajusteDe(semana).aseo_grupo : ajusteDe(semana).hospi_grupo;
    return (
      <select
        className="campo"
        aria-label={etiqueta}
        value={manual ?? ""}
        onChange={(e) => ajustar(semana, { [campo]: e.target.value ? Number(e.target.value) : null })}
      >
        <option value="">Automático ({nombreGrupo(grupoAuto(tipo, semana)) || "sin calcular"})</option>
        {grupos.map((g) => (
          <option key={g.id} value={g.id}>
            {g.nombre}
          </option>
        ))}
      </select>
    );
  };

  // Quien dirige la reunión hace la introducción, la oración inicial y la conclusión
  const esOracionInicial = (x: ParteGuardada) => x.tipo === "cancion" && /oraci/i.test(x.titulo) && x.seccion === "apertura";
  const esPresidencia = (x: ParteGuardada) => esOracionInicial(x) || x.tipo === "intro";

  async function asignar(p: ParteGuardada, campo: Campo, valor: string) {
    const id = valor ? Number(valor) : null;
    const antes = partes;
    // al elegir la oración inicial o la introducción, se llenan (si están vacías) las otras dos partes del presidente
    const tambien =
      campo === "asignado_id" && id !== null && esPresidencia(p)
        ? partes.filter((x) => x.semana === p.semana && x.orden !== p.orden && x.asignado_id === null && (esPresidencia(x) || x.tipo === "conclusion"))
        : [];
    const ordenes = new Set([p.orden, ...tambien.map((x) => x.orden)]);
    setPartes(partes.map((x) => (x.semana === p.semana && ordenes.has(x.orden) ? { ...x, [campo]: id } : x)));
    const res = await Promise.all(
      Array.from(ordenes).map((o) =>
        supabase.from("programa_partes").update({ [campo]: id }).eq("semana", p.semana).eq("reunion", reunion).eq("orden", o)
      )
    );
    const error = res.find((r) => r.error)?.error;
    if (error) {
      setPartes(antes);
      setMsg("No se pudo guardar la asignación: " + error.message);
    } else setMsg("");
  }

  const apoyoDe = (semana: string, rol: string) => apoyo.find((a) => a.semana === semana && a.rol === rol)?.asignado_id ?? null;
  async function asignarApoyo(semana: string, rol: string, valor: string) {
    const id = valor ? Number(valor) : null;
    const antes = apoyo;
    setApoyo([...apoyo.filter((a) => !(a.semana === semana && a.rol === rol)), { semana, rol, asignado_id: id }]);
    const { error } = await supabase
      .from("programa_apoyo")
      .upsert({ semana, reunion, rol, asignado_id: id }, { onConflict: "semana,reunion,rol" });
    if (error) {
      setApoyo(antes);
      setMsg("No se pudo guardar la asignación: " + error.message);
    } else setMsg("");
  }
  const selectorApoyo = (semana: string, rol: string, etiqueta: string) => {
    const actual = apoyoDe(semana, rol);
    if (soloLectura) return <div className="prog-ro">{nombrePub(actual) || "—"}</div>;
    return (
      <select
        className="campo"
        aria-label={etiqueta}
        value={actual ?? ""}
        onChange={(e) => asignarApoyo(semana, rol, e.target.value)}
      >
        <option value="">Sin asignar</option>
        {pubs
          .filter((x) => x.sexo !== "mujer" || x.id === actual)
          .map((x) => (
            <option key={x.id} value={x.id}>
              {nombreCorto(x)}
            </option>
          ))}
      </select>
    );
  };

  type ColTexto = "asignado_texto" | "titulo_manual";
  function editarTexto(p: ParteGuardada, valor: string, col: ColTexto = "asignado_texto") {
    setPartes(partes.map((x) => (x.semana === p.semana && x.orden === p.orden ? { ...x, [col]: valor } : x)));
  }
  async function guardarTexto(p: ParteGuardada, valor: string, col: ColTexto = "asignado_texto") {
    const { error } = await supabase
      .from("programa_partes")
      .update({ [col]: valor.trim() || null })
      .eq("semana", p.semana)
      .eq("reunion", reunion)
      .eq("orden", p.orden);
    setMsg(error ? "No se pudo guardar: " + error.message : "");
  }

  // Quién puede tener cada parte:
  // - Seamos mejores maestros (conversaciones): cualquier publicador, hermanas incluidas.
  // - Lectura de la Biblia, discurso de Seamos mejores maestros y lectores: cualquier hermano.
  // - Todas las demás partes (incluidas las oraciones): solo ancianos y siervos ministeriales.
  // - Discurso público: el orador se escribe a mano (puede ser de otra congregación).
  const cualquierHermano = (p: ParteGuardada) => p.tipo === "discurso" || p.tipo === "lectura" || p.tipo === "lector";
  const esNombrado = (x: Pub) => ["anciano", "siervo ministerial"].includes((x.privilegio ?? "").toLowerCase());
  const opciones = (p: ParteGuardada, actual: number | null, campo: Campo = "asignado_id") =>
    pubs.filter((x) => {
      if (x.id === actual) return true; // no esconder a quien ya está asignado
      if (p.tipo === "estudio" && campo === "ayudante_id") return x.sexo !== "mujer"; // lector del estudio: cualquier hermano
      if (p.tipo === "asignacion") return true;
      if (p.tipo === "resumen") return (x.privilegio ?? "").toLowerCase() === "anciano"; // lo da un anciano de la congregación
      if (x.sexo === "mujer") return false;
      return cualquierHermano(p) || esNombrado(x);
    });
  const lleva = (p: ParteGuardada) => p.tipo !== "cancion" || /oraci/i.test(p.titulo);
  const selector = (p: ParteGuardada, campo: Campo, etiqueta: string) =>
    soloLectura ? (
      <div className="prog-ro">
        {etiqueta === "Ayudante" || etiqueta === "Lector" ? `${etiqueta}: ` : ""}
        {nombrePub(p[campo]) || "—"}
      </div>
    ) : (
    <select
      className="campo"
      aria-label={etiqueta}
      value={p[campo] ?? ""}
      onChange={(e) => asignar(p, campo, e.target.value)}
    >
      <option value="">{etiqueta}</option>
      {opciones(p, p[campo], campo).map((x) => (
        <option key={x.id} value={x.id}>
          {nombreCorto(x)}
        </option>
      ))}
    </select>
  );

  async function cargar() {
    const d = lunesDeHoy(); // empieza en el lunes de la semana actual
    const leer = (cols: string) =>
      supabase.from("programa_semanas").select(cols).eq("reunion", reunion).gte("semana", d).order("semana").limit(soloEstaSemana ? 1 : 12).lte("semana", soloEstaSemana ? d : "9999-12-31");
    // por si las columnas dia o color todavía no existen en la base
    let r = await leer("semana, encabezado, color, dia");
    if (r.error) r = await leer("semana, encabezado, color");
    if (r.error) r = await leer("semana, encabezado");
    const lista = (r.data ?? []) as unknown as Guardada[];
    setGuardadas(lista);
    if (!lista.length) {
      setPartes([]);
      setApoyo([]);
      return;
    }
    const { data: ap } = await supabase
      .from("programa_apoyo")
      .select("semana, rol, asignado_id")
      .eq("reunion", reunion)
      .in("semana", lista.map((x) => x.semana));
    setApoyo((ap ?? []) as Apoyo[]);
    if (!soloLectura && reunion === "fin_semana") {
      // canción inicial y partes de la semana de la visita del superintendente (ocultas mientras no haya visita)
      const extras = lista.flatMap((x) =>
        [CANCION_INICIAL, ...EXTRAS_VISITA, ...(llevaCapitan(reunion, x.semana, capitanServicio) ? [CAPITAN] : [])].map((e) => ({
          semana: x.semana, reunion, seccion: "general", numero: null, detalle: "", requiere_ayudante: false, ...e,
        }))
      );
      await supabase.from("programa_partes").upsert(extras, { onConflict: "semana,reunion,orden", ignoreDuplicates: true });
    }
    const { data: p } = await supabase
      .from("programa_partes")
      .select("semana, orden, seccion, numero, titulo, minutos, tipo, requiere_ayudante, asignado_id, ayudante_id, asignado_texto, titulo_manual, minutos_manual")
      .eq("reunion", reunion)
      .in("semana", lista.map((x) => x.semana))
      .order("semana")
      .order("orden");
    setPartes((p ?? []) as ParteGuardada[]);
  }

  useEffect(() => {
    cargar();
  }, [reunion, capitanServicio]);

  async function elegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setMsg("Leyendo el archivo…");
    setNuevas([]);
    try {
      const { leerEpub } = await import("./programaEpub"); // el lector de EPUB solo se descarga al subir un archivo
      const semanas = await leerEpub(await f.arrayBuffer());
      setNuevas(semanas);
      setMsg("");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No pude leer el archivo.");
    }
  }

  async function guardar() {
    setOcupado(true);
    setMsg("Guardando…");
    for (const s of nuevas) {
      const a = await supabase
        .from("programa_semanas")
        .upsert(
          // el color solo se manda si se pudo sacar de la portada
          { semana: s.semana, reunion: s.reunion, encabezado: s.lectura || null, ...(s.color ? { color: s.color } : {}) },
          { onConflict: "semana,reunion" }
        );
      if (a.error) {
        setMsg("Error: " + a.error.message);
        setOcupado(false);
        return;
      }
      // upsert por orden: si se vuelve a subir el archivo no se pierden las asignaciones ya hechas
      const filas = s.partes.map((p) => ({ semana: s.semana, reunion: s.reunion, ...p }));
      const b = await supabase.from("programa_partes").upsert(filas, { onConflict: "semana,reunion,orden" });
      if (b.error) {
        setMsg("Error: " + b.error.message);
        setOcupado(false);
        return;
      }
      await supabase
        .from("programa_partes")
        .delete()
        .eq("semana", s.semana)
        .eq("reunion", s.reunion)
        .gt("orden", s.partes.length)
        .lt("orden", 90); // 90 es la canción inicial y 101 en adelante las partes de la visita del superintendente
    }
    const tipo = nuevas[0]?.reunion ?? reunion;
    setMsg(`Se guardaron ${nuevas.length} semanas (${NOMBRE_REUNION[tipo].toLowerCase()}).`);
    setNuevas([]);
    setOcupado(false);
    if (tipo === reunion) cargar();
    else setReunion(tipo);
  }

  const lunes = lunesDeHoy();
  const partesDe = (semana: string): ParteGuardada[] =>
    partesVisibles(partes.filter((x) => x.semana === semana), reunion, ajusteDe(semana).visita_sc);
  // Número de bosquejo mientras se escribe (por semana); al dar con uno de la lista se pone su título
  const [numBosquejo, setNumBosquejo] = useState<Record<string, string>>({});
  function elegirBosquejo(p: ParteGuardada, valor: string) {
    const n = valor.replace(/\D/g, "").slice(0, 3);
    setNumBosquejo({ ...numBosquejo, [p.semana]: n });
    const titulo = BOSQUEJOS[Number(n)];
    if (titulo) {
      editarTexto(p, titulo, "titulo_manual");
      guardarTexto(p, titulo, "titulo_manual");
    }
  }
  // Fin de semana con visita: las canciones de La Atalaya pueden cambiar, así que se elige el número
  const cancionEditable = (p: ParteGuardada) =>
    !soloLectura && reunion === "fin_semana" && p.tipo === "cancion" && ajusteDe(p.semana).visita_sc;
  const [numCancion, setNumCancion] = useState<Record<string, string>>({}); // lo que se va escribiendo, por semana y orden
  const claveCancion = (p: ParteGuardada) => `${p.semana}|${p.orden}`;
  // si la canción original lleva oración, la elegida a mano también
  const conOracion = (p: ParteGuardada) => /oraci/i.test(partes.find((x) => x.semana === p.semana && x.orden === p.orden)?.titulo ?? "");
  function escribirCancion(p: ParteGuardada, valor: string) {
    const n = valor.replace(/\D/g, "").slice(0, 3);
    setNumCancion({ ...numCancion, [claveCancion(p)]: n });
    if (CANCIONES[Number(n)]) editarTexto(p, textoCancion(n, conOracion(p)), "titulo_manual");
  }
  function guardarCancion(p: ParteGuardada) {
    const n = numCancion[claveCancion(p)];
    if (n === undefined) return;
    const texto = CANCIONES[Number(n)] ? textoCancion(n, conOracion(p)) : ""; // vacío o inválido: vuelve la del programa
    editarTexto(p, texto, "titulo_manual");
    guardarTexto(p, texto, "titulo_manual");
    const resto = { ...numCancion };
    delete resto[claveCancion(p)];
    setNumCancion(resto);
  }
  // Se muestra una semana a la vez; al cambiar de reunión se conserva la misma semana si existe
  const [semanaSel, setSemanaSel] = useState<string | null>(null);
  const semanaActual = guardadas.find((g) => g.semana === semanaSel) ?? guardadas[0] ?? null;
  const indiceSemana = semanaActual ? guardadas.indexOf(semanaActual) : 0;
  const irASemana = (i: number) => {
    const s = guardadas[Math.max(0, Math.min(guardadas.length - 1, i))];
    if (s) setSemanaSel(s.semana);
    setEdit(null);
  };
  const esDiscursoPublico = (p: ParteGuardada) => reunion === "fin_semana" && p.tipo === "publico" && p.orden < 90;
  // Color de la semana: en fin de semana, el del tema de La Atalaya (sacado de la portada o elegido a mano)
  const colorDe = (semana: string) =>
    (reunion === "fin_semana" && guardadas.find((g) => g.semana === semana)?.color) || AZUL;
  const secDe = (p: ParteGuardada) => seccionDe(reunion, p.seccion, colorDe(p.semana));
  async function guardarColor(semana: string, color: string) {
    const { error } = await supabase.from("programa_semanas").update({ color }).eq("semana", semana).eq("reunion", reunion);
    setMsg(error ? "No se pudo guardar el color: " + error.message : "");
  }
  // Cambiar el título y los minutos de cualquier parte (el cuaderno puede cambiar o se agregan intervenciones)
  const [edit, setEdit] = useState<{ semana: string; orden: number; titulo: string; minutos: string } | null>(null);
  async function guardarEdicion() {
    if (!edit) return;
    const t = edit.titulo.trim();
    const m = edit.minutos.trim() === "" ? null : Number(edit.minutos);
    const { error } = await supabase
      .from("programa_partes")
      .update({ titulo_manual: t || null, minutos_manual: m !== null && !Number.isNaN(m) ? m : null })
      .eq("semana", edit.semana)
      .eq("reunion", reunion)
      .eq("orden", edit.orden);
    if (error) {
      setMsg("No se pudo guardar: " + error.message);
      return;
    }
    setPartes(
      partes.map((x) =>
        x.semana === edit.semana && x.orden === edit.orden
          ? { ...x, titulo_manual: t || null, minutos_manual: m !== null && !Number.isNaN(m) ? m : null }
          : x
      )
    );
    setEdit(null);
    setMsg("");
  }
  // Parte opcional de capitán de servicio, si está habilitada para esta instalación.
  const capitanDe = (semana: string) =>
    llevaCapitan(reunion, semana, capitanServicio) ? partes.find((x) => x.semana === semana && x.orden === ORDEN_CAPITAN) ?? null : null;
  const nombrePub = (id: number | null) => {
    const x = pubs.find((y) => y.id === id);
    return x ? nombreCorto(x) : "";
  };

  // La hoja del PDF sale siempre en una sola hoja carta (iPhone y iPad no dejan cambiar el tamaño de la hoja).
  // La vista previa tiene la misma proporción que la hoja impresa, y la letra (--ph-f, en % del ancho) se
  // agranda hasta donde el programa todavía cabe: se prueba por mitades entre un mínimo y un máximo.
  const hojaRef = useRef<HTMLDivElement>(null);
  const dosColumnas = reunion === "entre_semana"; // entre semana tiene muchas partes: van en dos columnas
  const LETRA_MAX = dosColumnas ? 2.4 : 3.2;
  const [letra, setLetra] = useState(LETRA_MAX);
  const ajusteLetra = useRef({ lo: 1, hi: LETRA_MAX, listo: false, firma: "" });
  useEffect(() => {
    const el = hojaRef.current;
    if (!el || !el.clientWidth) return;
    const a = ajusteLetra.current;
    const firma = `${hoja}|${reunion}|${el.textContent?.length ?? 0}|${el.clientWidth}`;
    if (firma !== a.firma) {
      // cambió el contenido (otra semana, llegaron los nombres…): se vuelve a ajustar desde el máximo
      a.firma = firma;
      a.lo = 1;
      a.hi = LETRA_MAX;
      a.listo = false;
      if (letra !== LETRA_MAX) {
        setLetra(LETRA_MAX);
        return;
      }
    }
    if (a.listo) return;
    const cabe = el.scrollHeight <= el.clientWidth * 1.27; // alto útil de la hoja carta, con holgura para el pie del navegador
    if (cabe && letra >= a.hi) {
      a.listo = true;
      return;
    }
    if (cabe) a.lo = letra;
    else a.hi = letra;
    if (a.hi - a.lo < 0.05) {
      a.listo = true;
      a.firma = `${hoja}|${reunion}|${el.textContent?.length ?? 0}|${el.clientWidth}`;
      if (letra !== a.lo) setLetra(a.lo);
      return;
    }
    setLetra((a.lo + a.hi) / 2);
  });

  if (hoja) {
    const sem = guardadas.find((s) => s.semana === hoja);
    const filas = partesDe(hoja);
    const cancelada = ajusteDe(hoja).cancelada;
    const tema = colorDe(hoja);
    const capitan = capitanDe(hoja);
    const esCancion = (x: ParteGuardada) => x.tipo === "cancion" || x.tipo === "cancion_ini";
    const pintar = (lista: ParteGuardada[]) =>
      lista.map((x, i) => {
        const sec = secDe(x);
        const nueva = i === 0 || lista[i - 1].seccion !== x.seccion;
        const color = sec.nombre ? sec.color : tema;
        const nombres =
          x.tipo === "cancion_ini"
            ? ""
            : x.tipo === "publico"
            ? x.asignado_texto ?? ""
            : [nombrePub(x.asignado_id), x.requiere_ayudante ? nombrePub(x.ayudante_id) : ""].filter(Boolean).join(" / ");
        const lector = x.tipo === "estudio" ? nombrePub(x.ayudante_id) : "";
        return (
          <Fragment key={x.orden}>
            {nueva && sec.nombre && (
              <div className="ph-banda" style={{ background: sec.color }}>
                {sec.nombre}
              </div>
            )}
            <div className={esCancion(x) ? "ph-fila ph-can" : "ph-fila"} style={{ borderLeftColor: color }}>
              <div className="ph-t">
                <span>
                  {esCancion(x) && <span style={{ color }}>♪ </span>}
                  {x.numero !== null && <b style={{ color }}>{x.numero}. </b>}
                  {x.titulo}
                </span>
                {x.minutos !== null && <span className="ph-min">{x.minutos} min</span>}
              </div>
              {nombres && <div className="ph-nom">{nombres}</div>}
              {lector && <div className="ph-nom ph-lec">Lector: {lector}</div>}
            </div>
          </Fragment>
        );
      });
    // entre semana: a la izquierda apertura, Tesoros y Maestros; a la derecha Vida cristiana, cierre y lo demás
    const corte = dosColumnas ? filas.findIndex((x) => x.seccion === "vida") : -1;
    const izquierda = corte > 0 ? filas.slice(0, corte) : filas;
    const derecha = corte > 0 ? filas.slice(corte) : [];
    const apoyoYAseo = (
      <>
        <div className="ph-banda" style={{ background: tema }}>
          Acomodadores y micrófonos
        </div>
        <div className="ph-grid">
          {ROLES_APOYO.map(([rol, etiqueta]) => (
            <div key={rol} className="ph-celda">
              <div className="ph-et">{etiqueta}</div>
              <div className="ph-nom">{nombrePub(apoyoDe(hoja, rol)) || "—"}</div>
            </div>
          ))}
        </div>
        <div className="ph-banda" style={{ background: tema }}>
          {reunion === "fin_semana" ? (capitan ? "Aseo, hospitalidad y servicio" : "Aseo y hospitalidad") : "Aseo"}
        </div>
        <div className="ph-grid">
          <div className="ph-celda">
            <div className="ph-et">🧹 Aseo</div>
            <div className="ph-nom">{nombreGrupo(grupoDe("aseo", hoja)) || "—"}</div>
          </div>
          {reunion === "fin_semana" && (
            <div className="ph-celda">
              <div className="ph-et">🏠 Hospitalidad</div>
              <div className="ph-nom">{nombreGrupo(grupoDe("hospitalidad", hoja)) || "—"}</div>
            </div>
          )}
          {capitan && (
            <div className="ph-celda">
              <div className="ph-et">Capitán de servicio</div>
              <div className="ph-nom">{nombrePub(capitan.asignado_id) || "—"}</div>
            </div>
          )}
        </div>
      </>
    );
    return (
      <div className="tj">
        <div className="tj-bar no-print">
          <button className="btn btn-sec" onClick={() => setHoja(null)}>
            ← Volver
          </button>
          <button className="btn" onClick={() => window.print()}>
            Imprimir o guardar PDF
          </button>
        </div>
        <div className="card prog-hoja">
          <div className={derecha.length ? "ph ph-dos" : "ph ph-una"} ref={hojaRef} style={{ "--ph-f": letra } as CSSProperties}>
            <div className="ph-cab" style={{ background: tema }}>
              <div className="ph-reu">Reunión de {NOMBRE_REUNION[reunion].toLowerCase()}</div>
              <div className="ph-fecha">{sem ? fechaConDia(fechaDe(sem)) : rango(hoja)}</div>
              <div className="ph-sub">
                Semana del {rango(hoja)}
                {sem?.encabezado ? ` · ${sem.encabezado}` : ""}
              </div>
            </div>
            {cancelada && <div className="prog-cancel">REUNIÓN CANCELADA (ASAMBLEA)</div>}
            {!cancelada && ajusteDe(hoja).visita_sc && <div className="ph-aviso">Visita del superintendente de circuito</div>}
            {!cancelada &&
              (derecha.length ? (
                <div className="ph-cols">
                  <div>{pintar(izquierda)}</div>
                  <div>
                    {pintar(derecha)}
                    {apoyoYAseo}
                  </div>
                </div>
              ) : (
                <>
                  {pintar(izquierda)}
                  {apoyoYAseo}
                </>
              ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {!soloLectura && (
      <div className="card">
        <h3>Subir el programa</h3>
        <label className="et" htmlFor="epub-programa">
          EPUB de la Guía de actividades (entre semana) o de La Atalaya, edición de estudio (fin de semana)
        </label>
        <input id="epub-programa" className="campo" type="file" accept=".epub,application/epub+zip" onChange={elegirArchivo} />
        {msg && <p>{msg}</p>}
        {nuevas.length > 0 && (
          <>
            <p>
              Reunión de <b>{NOMBRE_REUNION[nuevas[0].reunion].toLowerCase()}</b>: encontré <b>{nuevas.length} semanas</b>, del{" "}
              {fechaLarga(nuevas[0].semana)} al {fechaLarga(nuevas[nuevas.length - 1].semana)}.
            </p>
            {nuevas.map((s) => (
              <div className="item" key={s.reunion + s.semana}>
                <div>
                  <div className="nom">{s.titulo}</div>
                  <div className="det">
                    {s.lectura ? `${s.lectura} · ` : ""}
                    {s.partes.length} partes
                  </div>
                </div>
              </div>
            ))}
            <button className="btn btn-bl" onClick={guardar} disabled={ocupado}>
              Guardar {nuevas.length} semanas
            </button>
          </>
        )}
      </div>
      )}

      <div className="tabs">
        {(Object.keys(NOMBRE_REUNION) as Reunion[]).map((r) => (
          <button key={r} className={reunion === r ? "on" : ""} onClick={() => setReunion(r)}>
            {NOMBRE_REUNION[r]}
          </button>
        ))}
      </div>
      {!soloLectura && guardadas.length > 0 && (
        <label className="prog-check" style={{ margin: "0 0 12px" }}>
          Día habitual de esta reunión:
          <select className="campo prog-dia" value={habitual[reunion]} onChange={(e) => cambiarHabitual(Number(e.target.value))}>
            {DIAS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </label>
      )}

      {guardadas.length > 1 && semanaActual && (
        <div className="prog-nav">
          <button aria-label="Semana anterior" disabled={indiceSemana <= 0} onClick={() => irASemana(indiceSemana - 1)}>
            ‹
          </button>
          <div>
            <b>{rango(semanaActual.semana)}</b>
            <small>
              {semanaActual.semana === lunes ? "Esta semana" : `Semana ${indiceSemana + 1} de ${guardadas.length}`}
              {indiceSemana > 0 && (
                <button className="prog-hoy" onClick={() => irASemana(0)}>
                  Ir a esta semana
                </button>
              )}
            </small>
          </div>
          <button aria-label="Semana siguiente" disabled={indiceSemana >= guardadas.length - 1} onClick={() => irASemana(indiceSemana + 1)}>
            ›
          </button>
        </div>
      )}

      {(semanaActual ? [semanaActual] : []).map((s) => (
        <div className="card" key={s.semana} style={reunion === "fin_semana" ? { borderTop: `5px solid ${colorDe(s.semana)}` } : undefined}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>
              Semana del {fechaLarga(s.semana)}
              {s.encabezado ? ` · ${s.encabezado}` : ""}
              {s.semana === lunes && <span className="det"> · Esta semana</span>}
              <div className="det" style={{ margin: "2px 0 0", fontWeight: 400 }}>{fechaConDia(fechaDe(s))}</div>
            </h3>
            <button
              className="btn-mini"
              onClick={() => {
                setHoja(s.semana);
                window.scrollTo(0, 0);
              }}
            >
              Imprimir
            </button>
          </div>
          {!soloLectura && (
            <div className="prog-acciones">
              <button className="btn-mini" onClick={() => ajustar(s.semana, { cancelada: !ajusteDe(s.semana).cancelada })}>
                {ajusteDe(s.semana).cancelada ? "Restablecer reunión" : "Cancelar reunión (asamblea)"}
              </button>
              {!ajusteDe(s.semana).cancelada && (
                <label className="prog-check">
                  <input
                    type="checkbox"
                    checked={ajusteDe(s.semana).visita_sc}
                    onChange={(e) => ajustar(s.semana, { visita_sc: e.target.checked })}
                  />
                  Visita del superintendente de circuito
                </label>
              )}
              {!ajusteDe(s.semana).cancelada && (
                <label className="prog-check">
                  Día:
                  <select
                    className="campo prog-dia"
                    aria-label="Día de la reunión de esta semana"
                    value={s.dia ?? ""}
                    onChange={(e) => cambiarDia(s.semana, e.target.value === "" ? null : Number(e.target.value))}
                  >
                    <option value="">Habitual ({DIAS[habitual[reunion]].toLowerCase()})</option>
                    {DIAS.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {reunion === "fin_semana" && (
                <label className="prog-check">
                  <input
                    type="color"
                    className="prog-color"
                    aria-label="Color de la semana"
                    value={colorDe(s.semana)}
                    onChange={(e) => setGuardadas(guardadas.map((g) => (g.semana === s.semana ? { ...g, color: e.target.value } : g)))}
                    onBlur={(e) => guardarColor(s.semana, e.target.value)}
                  />
                  Color (tema de La Atalaya)
                </label>
              )}
            </div>
          )}
          {ajusteDe(s.semana).cancelada ? (
            <div className="prog-cancel">Reunión cancelada (asamblea). El aseo y la hospitalidad se recorren a la siguiente semana.</div>
          ) : (
            <>
          {ajusteDe(s.semana).visita_sc && (
            <div className="prog-aviso">Semana de la visita del superintendente de circuito</div>
          )}
          {partesDe(s.semana)
            .map((p, i, todas) => {
              const sec = secDe(p);
              const nuevaSeccion = i === 0 || todas[i - 1].seccion !== p.seccion;
              return (
                <div key={p.orden}>
                  {nuevaSeccion && sec.nombre && (
                    <div className="prog-banda" style={{ background: sec.color }}>
                      {sec.nombre}
                    </div>
                  )}
                  <div className="prog-parte">
                    <div className="prog-t">
                      <span style={{ color: sec.nombre ? sec.color : undefined }}>
                        {p.numero !== null ? `${p.numero}. ` : ""}
                        {p.titulo}
                      </span>
                      {p.minutos !== null && <span className="det">{p.minutos} min</span>}
                      {!soloLectura && (
                        <button
                          className="prog-lapiz"
                          aria-label="Editar título y minutos"
                          onClick={() =>
                            setEdit({ semana: p.semana, orden: p.orden, titulo: esDiscursoPublico(p) ? temaDiscurso(p) : p.titulo, minutos: p.minutos === null ? "" : String(p.minutos) })
                          }
                        >
                          ✎
                        </button>
                      )}
                    </div>
                    {edit && edit.semana === p.semana && edit.orden === p.orden && (
                      <div className="prog-sel">
                        <input
                          className="campo"
                          aria-label="Título"
                          placeholder={esDiscursoPublico(p) ? "Título del discurso" : "Título"}
                          value={edit.titulo}
                          maxLength={160}
                          onChange={(e) => setEdit({ ...edit, titulo: e.target.value })}
                        />
                        <input
                          className="campo"
                          style={{ flex: "0 0 90px" }}
                          aria-label="Minutos"
                          inputMode="numeric"
                          placeholder="Min."
                          value={edit.minutos}
                          onChange={(e) => setEdit({ ...edit, minutos: e.target.value.replace(/\D/g, "") })}
                        />
                        <button className="btn-mini" onClick={guardarEdicion}>
                          Listo
                        </button>
                        <button className="btn-mini" onClick={() => setEdit(null)}>
                          Cancelar
                        </button>
                      </div>
                    )}
                    {cancionEditable(p) && (
                      <div className="prog-sel">
                        <input
                          className="campo"
                          aria-label="Número de canción"
                          inputMode="numeric"
                          placeholder="Número de canción (si cambia en la visita)"
                          value={numCancion[claveCancion(p)] ?? numeroCancion(p.titulo) ?? ""}
                          maxLength={3}
                          onChange={(e) => escribirCancion(p, e.target.value)}
                          onBlur={() => guardarCancion(p)}
                        />
                      </div>
                    )}
                    {(lleva(p) || p.requiere_ayudante || p.tipo === "estudio") && !(soloLectura && p.tipo === "cancion_ini") && (
                      <div className="prog-sel">
                        {p.tipo === "cancion_ini" ? (
                          <input
                            className="campo"
                            aria-label="Número de canción"
                            inputMode="numeric"
                            placeholder="Número de canción (la elige el orador)"
                            value={p.asignado_texto ?? ""}
                            maxLength={4}
                            onChange={(e) => editarTexto(p, e.target.value.replace(/\D/g, ""))}
                            onBlur={(e) => guardarTexto(p, e.target.value)}
                          />
                        ) : p.tipo === "publico" && soloLectura ? (
                          <div className="prog-ro">{p.asignado_texto || "—"}</div>
                        ) : p.tipo === "publico" ? (
                          <>
                          {esDiscursoPublico(p) && (
                            <input
                              className="campo"
                              style={{ flex: "0 0 84px" }}
                              aria-label="Número de bosquejo"
                              inputMode="numeric"
                              placeholder="Núm."
                              value={numBosquejo[p.semana] ?? numeroBosquejo(temaDiscurso(p)) ?? ""}
                              onChange={(e) => elegirBosquejo(p, e.target.value)}
                            />
                          )}
                          {esDiscursoPublico(p) && (
                            <input
                              className="campo"
                              aria-label="Título del discurso"
                              placeholder="Título del discurso"
                              value={temaDiscurso(p)}
                              maxLength={160}
                              onChange={(e) => editarTexto(p, e.target.value, "titulo_manual")}
                              onBlur={(e) => guardarTexto(p, e.target.value, "titulo_manual")}
                            />
                          )}
                          <input
                            className="campo"
                            aria-label="Orador"
                            placeholder="Orador (nombre y congregación)"
                            value={p.asignado_texto ?? ""}
                            maxLength={120}
                            onChange={(e) => editarTexto(p, e.target.value)}
                            onBlur={(e) => guardarTexto(p, e.target.value)}
                          />
                          </>
                        ) : (
                          lleva(p) && selector(p, "asignado_id", "Asignado")
                        )}
                        {p.requiere_ayudante && selector(p, "ayudante_id", "Ayudante")}
                        {p.tipo === "estudio" && selector(p, "ayudante_id", "Lector")}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          <div className="prog-banda" style={{ background: colorDe(s.semana) }}>
            Acomodadores y micrófonos
          </div>
          <div className="prog-apoyo">
            {ROLES_APOYO.map(([rol, etiqueta]) => (
              <label key={rol} className="prog-rol">
                <span>{etiqueta}</span>
                {selectorApoyo(s.semana, rol, etiqueta)}
              </label>
            ))}
          </div>
          <div className="prog-banda" style={{ background: colorDe(s.semana) }}>
            {reunion !== "fin_semana" ? "Aseo" : capitanDe(s.semana) ? "Aseo, hospitalidad y servicio" : "Aseo y hospitalidad"}
          </div>
          <div className="prog-apoyo">
            <label className="prog-rol">
              <span>Grupo de aseo</span>
              {selectorGrupo("aseo", s.semana, "Grupo de aseo")}
            </label>
            {reunion === "fin_semana" && (
              <label className="prog-rol">
                <span>Grupo de hospitalidad</span>
                {selectorGrupo("hospitalidad", s.semana, "Grupo de hospitalidad")}
              </label>
            )}
            {capitanDe(s.semana) && (
              <label className="prog-rol">
                <span>Capitán de servicio</span>
                {selector(capitanDe(s.semana)!, "asignado_id", "Sin asignar")}
              </label>
            )}
          </div>
          {/* salidas de discursantes: solo nombrados (no se muestra a cuentas de publicador o asistencia ni en la hoja) */}
          {reunion === "fin_semana" && !soloEstaSemana && (
            <Salidas semana={s.semana} fechaSugerida={fechaDe(s)} pubs={pubs} soloLectura={soloLectura} />
          )}
            </>
          )}
        </div>
      ))}
      {guardadas.length === 0 && !nuevas.length && (
        <p>Todavía no hay semanas de {NOMBRE_REUNION[reunion].toLowerCase()}.{soloLectura ? "" : " Sube el EPUB para empezar."}</p>
      )}
    </div>
  );
}
