import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { hoyISO, nombreCorto, norm } from "./util";
import { COLOR_SALIDA, EnlaceMapa, horaCorta, textoBosquejo } from "./Salidas";
import type { Salida } from "./Salidas";
import BotonAvisos from "./BotonAvisos";
import { AZUL, DIA_HABITUAL, ORDEN_CAPITAN, fechaLarga, llevaCapitan, seccionDe, NOMBRE_REUNION, ROLES_APOYO, fechaConDia, grupoRotacion, lunesDeHoy, partesVisibles, sumarDias } from "./programaVista";
import type { Ajuste, Grupo, ParteGuardada, Reunion, Rotacion } from "./programaVista";

type Pub = { id: number; nombre: string; nombre_comun: string | null };
// banda = nombre de la sección del programa (como en la guía); icono para aseo y hospitalidad
type Fila = { titulo: string; detalle: string; banda: string; color: string; numero?: number | null; icono?: string; salon?: string };
// una reunión con su fecha; reunion = null es un aviso de la semana (aseo) cuando ya no queda reunión esa semana
type Dia = { fecha: string; reunion: Reunion | null; color: string; filas: Fila[]; etiqueta?: string };

// Asignaciones próximas de la persona ligada a la cuenta (pestaña Cuentas del administrador):
// partes, ayudante, lector, acomodadores y micrófonos, y el aseo y la hospitalidad de su grupo.
export default function MisAsignaciones() {
  const [semanas, setSemanas] = useState<Dia[] | null>(null);
  const [nombre, setNombre] = useState("");
  const [grupo, setGrupo] = useState<string | null>(null); // nombre del grupo de la cuenta ("" = sin grupo)
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    (async () => {
      const { data: ses } = await supabase.auth.getSession();
      const uid = ses.session?.user.id;
      if (!uid) return;
      const u = await supabase.from("usuarios").select("publicador_id, grupo_id").eq("id", uid).maybeSingle();
      const yo = (u.data?.publicador_id ?? null) as number | null;
      if (u.error || yo === null) {
        setAviso("Tu cuenta todavía no está ligada a tu nombre. Avisa al administrador.");
        setSemanas([]);
        return;
      }
      const desde = lunesDeHoy();
      const leerSemanas = (cols: string) => supabase.from("programa_semanas").select(cols).gte("semana", desde).order("semana").limit(40);
      const [rPubs, rGrupos, rSem0, rAju, rRot, rMiGrupo, rDias, rGrupoRpc, rCapitan] = await Promise.all([
        supabase.rpc("programa_publicadores"),
        supabase.rpc("programa_grupos"),
        leerSemanas("semana, reunion, dia, color"),
        supabase.from("programa_ajustes").select("semana, cancelada, visita_sc, aseo_grupo, hospi_grupo"),
        supabase.from("programa_rotacion").select("tipo, semana, grupo_id"),
        supabase.from("publicadores").select("grupo_id").eq("id", yo).maybeSingle(), // solo el administrador lee esta tabla
        supabase.from("programa_dias").select("reunion, dia"),
        supabase.rpc("mi_grupo_programa"), // grupo de la ficha ligada; sirve para cualquier rol
        supabase.rpc("capitan_servicio_activo"),
      ]);
      const rSem = rSem0.error ? await leerSemanas("semana, reunion") : rSem0; // por si la columna dia todavía no existe
      const habitual = { ...DIA_HABITUAL };
      for (const x of (rDias.data ?? []) as { reunion: Reunion; dia: number }[]) habitual[x.reunion] = x.dia;
      const pubs = (rPubs.data ?? []) as Pub[];
      const grupos = (rGrupos.data ?? []) as Grupo[];
      grupos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }));
      const guardadas = (rSem.data ?? []) as unknown as { semana: string; reunion: Reunion; dia?: number | null; color?: string | null }[];
      const ajustes = (rAju.data ?? []) as Ajuste[];
      const rotacion = (rRot.data ?? []) as Rotacion[];
      // si la función todavía no existe en la base, se usa lo de antes (ficha para el admin, grupo de la cuenta para los demás)
      const miGrupo = ((rGrupoRpc.error ? rMiGrupo.data?.grupo_id ?? u.data?.grupo_id : rGrupoRpc.data) ?? null) as number | null;
      const fechas = Array.from(new Set(guardadas.map((g) => g.semana))).sort();
      const [rPartes, rApoyo] = fechas.length
        ? await Promise.all([
            supabase
              .from("programa_partes")
              .select("semana, reunion, orden, seccion, numero, titulo, minutos, tipo, requiere_ayudante, asignado_id, ayudante_id, asignado_texto, titulo_manual, minutos_manual")
              .in("semana", fechas)
              .or(`asignado_id.eq.${yo},ayudante_id.eq.${yo},tipo.in.(publico,atalaya,estudio)`)
              .order("orden"),
            supabase.from("programa_apoyo").select("semana, reunion, rol").in("semana", fechas).eq("asignado_id", yo),
          ])
        : [{ data: [] }, { data: [] }];
      const partes = (rPartes.data ?? []) as (ParteGuardada & { reunion: Reunion })[];
      const apoyo = (rApoyo.data ?? []) as { semana: string; reunion: Reunion; rol: string }[];

      const persona = pubs.find((p) => p.id === yo);
      setNombre(persona ? nombreCorto(persona) : "");
      setGrupo(grupos.find((g) => g.id === miGrupo)?.nombre ?? "");
      const nombreDe = (id: number | null) => {
        const p = pubs.find((x) => x.id === id);
        return p ? nombreCorto(p) : "";
      };
      // El orador se escribe a mano: cuenta como mío si el texto trae todas las palabras de mi nombre
      const mias = persona ? norm(nombreCorto(persona)).split(/\s+/).filter((w) => w.length > 1) : [];
      const soyOrador = (texto: string | null) => {
        if (!texto || mias.length < 2) return false;
        const palabras = norm(texto).split(/[^a-z0-9ñ]+/);
        return mias.every((w) => palabras.includes(w));
      };
      const min = (p: ParteGuardada) => (p.minutos !== null ? `${p.minutos} min` : "");
      const une = (...t: string[]) => t.filter(Boolean).join(" · ");

      const hoy = hoyISO();
      const salida: Dia[] = [];
      for (const semana of fechas) {
        const aj = ajustes.find((a) => a.semana === semana);
        if (aj?.cancelada) continue; // asamblea: no hay reunión
        // reuniones de la semana que todavía no pasan, por fecha
        const reuniones = guardadas
          .filter((g) => g.semana === semana)
          .map((g) => ({
            reunion: g.reunion,
            fecha: sumarDias(semana, g.dia ?? habitual[g.reunion]),
            color: (g.reunion === "fin_semana" && g.color) || AZUL, // fin de semana: color del tema de La Atalaya
          }))
          .filter((g) => g.fecha >= hoy)
          .sort((a, b) => a.fecha.localeCompare(b.fecha));
        const toca = (tipo: "aseo" | "hospitalidad") =>
          miGrupo !== null && ((tipo === "aseo" ? aj?.aseo_grupo : aj?.hospi_grupo) ?? grupoRotacion(tipo, semana, rotacion, grupos, ajustes)) === miGrupo;
        reuniones.forEach(({ reunion, fecha, color }, n) => {
          const filas: Fila[] = [];
          const lista = partes.filter((p) => p.semana === semana && p.reunion === reunion);
          for (const p of partesVisibles(lista, reunion, !!aj?.visita_sc)) {
            if (p.tipo === "cancion_ini") continue;
            const sec = seccionDe(reunion, p.seccion, color);
            const de = { banda: sec.nombre, color: sec.nombre ? sec.color : color, numero: p.numero };
            if (p.tipo === "publico") {
              if (soyOrador(p.asignado_texto)) filas.push({ ...de, titulo: p.titulo, detalle: min(p) });
              continue;
            }
            if (p.asignado_id === yo) {
              const con = p.requiere_ayudante && p.ayudante_id ? `Con ${nombreDe(p.ayudante_id)}` : "";
              filas.push({ ...de, titulo: p.titulo, detalle: une(min(p), con) });
            }
            if (p.ayudante_id === yo && p.requiere_ayudante)
              filas.push({ ...de, titulo: p.titulo, detalle: une(min(p), p.asignado_id ? `Ayudante de ${nombreDe(p.asignado_id)}` : "Ayudante") });
            if (p.ayudante_id === yo && p.tipo === "estudio") filas.push({ ...de, titulo: p.titulo, detalle: "Lector" });
          }
          for (const [rol, etiqueta] of ROLES_APOYO)
            if (apoyo.some((a) => a.semana === semana && a.reunion === reunion && a.rol === rol)) filas.push({ titulo: etiqueta, detalle: "", banda: "Acomodadores y micrófonos", color });
          if (llevaCapitan(reunion, semana, Boolean(rCapitan.data)) && lista.some((p) => p.orden === ORDEN_CAPITAN && p.asignado_id === yo))
            filas.push({ titulo: "Capitán de servicio", detalle: "", banda: "Servicio del campo", color });
          if (reunion === "fin_semana" && toca("hospitalidad")) filas.push({ titulo: "Hospitalidad", detalle: "Le toca a tu grupo", banda: "", color, icono: "🏠" });
          // el aseo es por semana: se avisa en la primera reunión que queda de esa semana
          if (n === 0 && toca("aseo")) filas.push({ titulo: "Aseo", detalle: "Le toca a tu grupo esta semana", banda: "", color, icono: "🧹" });
          if (filas.length) salida.push({ fecha, reunion, color, filas });
        });
        // si ya no queda reunión esa semana (o falta cargar su programa), el aseo se avisa aparte hasta el domingo
        if (!reuniones.length && sumarDias(semana, 6) >= hoy && toca("aseo"))
          salida.push({ fecha: semana, reunion: null, color: AZUL, filas: [{ titulo: "Aseo", detalle: "Le toca a tu grupo esta semana", banda: "", color: AZUL, icono: "🧹" }] });
      }
      // discursos que el hermano da en otra congregación (la base solo se los muestra a ancianos y siervos)
      const rSal = await supabase
        .from("programa_salidas")
        .select("id, semana, orador_id, bosquejo, congregacion, salon, fecha, hora")
        .eq("orador_id", yo)
        .gte("semana", desde);
      for (const x of (rSal.data ?? []) as Salida[]) {
        const fecha = x.fecha ?? sumarDias(x.semana, 6);
        if (fecha < hoy) continue;
        salida.push({
          fecha,
          reunion: null,
          etiqueta: "Salida",
          color: COLOR_SALIDA,
          filas: [
            {
              titulo: `Discurso en ${x.congregacion || "otra congregación"}`,
              detalle: [x.bosquejo ? `Bosquejo ${textoBosquejo(x.bosquejo)}` : "", horaCorta(x.hora)].filter(Boolean).join(" · "),
              banda: "",
              color: COLOR_SALIDA,
              salon: x.salon ?? undefined,
            },
          ],
        });
      }
      salida.sort((a, b) => a.fecha.localeCompare(b.fecha));
      setSemanas(salida);
    })();
  }, []);

  if (semanas === null) return <p className="sin-datos">Cargando...</p>;
  const hoy = hoyISO();
  return (
    <div>
      <div className="card">
        <h3 style={{ marginBottom: 4 }}>Mis asignaciones</h3>
        {aviso ? <p style={{ marginBottom: 0 }}>{aviso}</p> : <p className="det" style={{ margin: 0 }}>{nombre ? `${nombre} · ` : ""}{grupo ? `${grupo} · ` : ""}De hoy en adelante</p>}
        {!aviso && grupo === "" && <p className="det" style={{ margin: "6px 0 0", color: "#a4262c" }}>Tu cuenta no tiene grupo, así que no se puede mostrar el aseo ni la hospitalidad. Avisa al administrador.</p>}
        {!aviso && <BotonAvisos />}
      </div>
      {semanas.map((s) => (
        <div className={s.etiqueta ? "card card-salida" : "card"} key={s.fecha + s.reunion + (s.etiqueta ?? "")}>
          <div className="prog-cab" style={{ borderBottomColor: s.color }}>
            <div className="prog-fecha" style={{ color: s.color }}>
              {s.reunion || s.etiqueta ? fechaConDia(s.fecha).toUpperCase() : `SEMANA DEL ${fechaLarga(s.fecha).toUpperCase()}`}
              {s.reunion && s.fecha === hoy && <span className="det"> · HOY</span>}
            </div>
            <div className="prog-lect">{s.reunion ? NOMBRE_REUNION[s.reunion] : s.etiqueta ?? "Esta semana"}</div>
          </div>
          {s.filas.map((f, i) => (
            <div key={i}>
              {f.banda && f.banda !== s.filas[i - 1]?.banda && (
                <div className="prog-banda" style={{ background: f.color }}>
                  {f.banda}
                </div>
              )}
              <div className="prog-parte">
                <div className="prog-t">
                  <span style={{ color: f.banda || s.etiqueta ? f.color : undefined }}>
                    {f.icono && <span className="prog-icono">{f.icono}</span>}
                    {f.numero != null ? `${f.numero}. ` : ""}
                    {f.titulo}
                  </span>
                </div>
                {f.detalle && <div className="det" style={{ margin: 0 }}>{f.detalle}</div>}
                {f.salon && (
                  <>
                    {!/^https?:\/\//i.test(f.salon) && <div className="det" style={{ margin: 0 }}>{f.salon}</div>}
                    <EnlaceMapa salon={f.salon} />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
      {!aviso && semanas.length === 0 && <p className="sin-datos">No tienes asignaciones próximas.</p>}
    </div>
  );
}
