-- =====================================================================
-- Esquema inicial de Gestión Congregacional (base vacía).
-- Fuente de verdad. Los cambios se aplican a mano en Supabase (SQL Editor)
-- y se reflejan aquí. Este archivo describe el estado final; no está
-- pensado para correrse tal cual sobre una base que ya lo tiene.
-- =====================================================================

-- ---------- Tablas ----------
create table grupos (
  id bigint generated always as identity primary key,
  nombre text not null
);

create table publicadores (
  id bigint generated always as identity primary key,
  nombre text not null,
  grupo_id bigint references grupos(id) on delete set null,
  fecha_nacimiento date,
  fecha_bautismo date,
  otras_ovejas boolean default true,
  privilegio text default 'publicador',   -- 'publicador' | 'siervo ministerial' | 'anciano'
  precursor text default 'ninguno',       -- 'ninguno' | 'regular' | 'especial'
  activo boolean default true,
  sexo text check (sexo in ('hombre','mujer')),
  codigo text unique,                     -- Código interno definido por cada congregación.
  nombre_comun text,                      -- 'APELLIDO NOMBRE'
  telefono text
);

create table informes (
  id bigint generated always as identity primary key,
  publicador_id bigint not null references publicadores(id) on delete cascade,
  mes date not null,                      -- siempre día 1
  participo boolean not null default false,
  cursos int default 0,
  precursor_auxiliar boolean default false,
  horas int default 0,
  comentarios text,
  enviado_en timestamptz default now(),
  tipo text check (tipo in ('publicador','auxiliar','regular')),
  unique (publicador_id, mes)
);

create table usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  rol text not null,
  grupo_id bigint references grupos(id),
  constraint usuarios_rol_check check (rol in ('administrador','anciano','asistencia','publicador'))
);

create table reuniones (
  id bigint generated always as identity primary key,
  fecha date not null,
  tipo text not null check (tipo in ('entre_semana','fin_semana')),
  asistencia int not null check (asistencia between 0 and 2000),
  unique (fecha, tipo)
);

create table informe_s1 (
  mes date primary key,
  activos_manual int check (activos_manual >= 0)
);

-- Configuración no pública de la instalación. La zona horaria se ajusta por congregación.
create table if not exists public.app_config (
  id boolean primary key default true check (id),
  timezone text not null default 'America/Mexico_City',
  capitan_servicio boolean not null default false
);
insert into public.app_config (id) values (true) on conflict (id) do nothing;
alter table public.app_config enable row level security;
revoke all on public.app_config from public, anon, authenticated;

-- La parte opcional de capitán de servicio se desactiva por defecto.
-- El administrador puede activarla con UPDATE public.app_config.
create or replace function public.capitan_servicio_activo() returns boolean
language sql stable security definer set search_path = ''
as $
  select coalesce(
    (select capitan_servicio from public.app_config where id = true),
    false
  )
$;
revoke all on function public.capitan_servicio_activo() from public, anon;
grant execute on function public.capitan_servicio_activo() to authenticated;

-- ---------- Funciones auxiliares ----------
create or replace function es_admin() returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from usuarios where id = auth.uid() and rol = 'administrador') $$;

create or replace function es_asistencia() returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from usuarios where id = auth.uid() and rol = 'asistencia') $$;

create or replace function mi_grupo() returns bigint
language sql security definer set search_path = public stable as
$$ select grupo_id from usuarios where id = auth.uid() $$;

create or replace function public.hoy_local() returns date
language sql stable security definer set search_path = ''
as $$
  select (now() at time zone coalesce(
    (select timezone from public.app_config where id = true),
    'America/Mexico_City'
  ))::date
$$;
revoke all on function public.hoy_local() from public;
grant execute on function public.hoy_local() to anon, authenticated;

-- Mes que recibe la encuesta: el último día del mes ya apunta a ese mes y se
-- mantiene hasta el penúltimo día del mes siguiente.
create or replace function public.mes_informe() returns date
language sql stable set search_path = ''
as $$
  select case
    when extract(day from (hoy + 1)) = 1
      then date_trunc('month', hoy)::date
    else (date_trunc('month', hoy) - interval '1 month')::date
  end
  from (select public.hoy_local() as hoy) t
$$;

-- ---------- Tipo de informe ----------
create or replace function asignar_tipo_informe() returns trigger
language plpgsql security definer set search_path = public as
$$
declare prec text; calc boolean := false;
begin
  if tg_op = 'INSERT' then
    calc := new.tipo is null;
  elsif new.precursor_auxiliar is distinct from old.precursor_auxiliar then
    calc := true;
  end if;
  if calc then
    select precursor into prec from publicadores where id = new.publicador_id;
    new.tipo := case
      when new.precursor_auxiliar then 'auxiliar'
      when prec in ('regular','especial') then 'regular'
      else 'publicador' end;
  end if;
  return new;
end $$;

drop trigger if exists trg_tipo_informe on informes;
create trigger trg_tipo_informe before insert or update on informes
  for each row execute function asignar_tipo_informe();

-- ---------- Encuesta pública ----------
create or replace function lista_publicadores()
returns table (id bigint, nombre_comun text)
language sql security definer set search_path = public stable as
$$ select id, coalesce(nullif(trim(nombre_comun), ''), nombre)
   from publicadores where activo order by 2 $$;

create or replace function enviar_informe(
  p_id bigint, p_participo boolean, p_cursos int,
  p_horas int, p_aux boolean, p_comentarios text)
returns text
language plpgsql security definer set search_path = public as
$$
declare m date := mes_informe(); prec text;
begin
  select precursor into prec from publicadores where id = p_id and activo;
  if not found then
    return 'no_existe';
  end if;
  if exists (select 1 from informes where publicador_id = p_id and mes = m) then
    return 'ya_enviado';
  end if;
  insert into informes (publicador_id, mes, participo, cursos, horas,
                        precursor_auxiliar, comentarios)
  values (p_id, m,
          p_participo or p_aux or coalesce(p_cursos,0) > 0 or coalesce(p_horas,0) > 0,
          greatest(coalesce(p_cursos,0),0),
          greatest(coalesce(p_horas,0),0),
          coalesce(p_aux,false),
          nullif(left(trim(coalesce(p_comentarios,'')), 300), ''));
  -- El texto que se muestra al enviar depende del resultado (la encuesta acepta cualquier 'ok*')
  return case when coalesce(p_aux,false) then 'ok_auxiliar'
              when prec in ('regular','especial') then 'ok_regular'
              else 'ok' end;
end $$;

-- ---------- Dashboard, S-1 y totales (solo authenticated) ----------
create or replace function tablero_mes(p_mes date default null)
returns json
language plpgsql security definer set search_path = public stable as
$$
declare
  m date;
  g bigint := mi_grupo();
  adm boolean := es_admin();
begin
  if not adm and not exists
     (select 1 from usuarios where id = auth.uid() and rol = 'anciano') then
    raise exception 'No autorizado';
  end if;
  m := case when adm and p_mes is not null then p_mes else mes_informe() end;
  return json_build_object(
    'mes', m,
    'mi_grupo', g,
    'grupos', (select coalesce(json_agg(json_build_object('id', id, 'nombre', nombre)
                 order by nombre), '[]'::json) from grupos),
    'pubs', (select coalesce(json_agg(json_build_object(
                 'id', id,
                 'nombre', coalesce(nullif(trim(nombre_comun), ''), nombre),
                 'grupo_id', grupo_id)
               order by coalesce(nullif(trim(nombre_comun), ''), nombre)), '[]'::json)
             from publicadores where activo),
    'infs', (select coalesce(json_agg(json_build_object(
                 'id', i.id, 'publicador_id', i.publicador_id, 'participo', i.participo,
                 'cursos', i.cursos, 'horas', i.horas,
                 'precursor_auxiliar', i.precursor_auxiliar,
                 'comentarios', case when adm or p.grupo_id = g then i.comentarios end)),
               '[]'::json)
             from informes i join publicadores p on p.id = i.publicador_id
             where i.mes = m and p.activo)
  );
end $$;

create or replace function resumen_s1(p_mes date)
returns json
language plpgsql security definer set search_path = public stable as
$$
declare r json;
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  select json_build_object(
    'activos_calc', (select count(distinct publicador_id) from informes
                     where participo
                       and mes between (p_mes - interval '5 months')::date and p_mes),
    'activos_manual', (select activos_manual from informe_s1 where mes = p_mes),
    'pub_inf', count(*) filter (where tipo = 'publicador'),
    'pub_cur', coalesce(sum(cursos) filter (where tipo = 'publicador'), 0),
    'aux_inf', count(*) filter (where tipo = 'auxiliar'),
    'aux_hor', coalesce(sum(horas) filter (where tipo = 'auxiliar'), 0),
    'aux_cur', coalesce(sum(cursos) filter (where tipo = 'auxiliar'), 0),
    'reg_inf', count(*) filter (where tipo = 'regular'),
    'reg_hor', coalesce(sum(horas) filter (where tipo = 'regular'), 0),
    'reg_cur', coalesce(sum(cursos) filter (where tipo = 'regular'), 0)
  ) into r
  from informes where mes = p_mes and participo;
  return r;
end $$;

create or replace function totales_anio(p_anio int)
returns json
language plpgsql security definer set search_path = public stable as
$$
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  return (
    select coalesce(json_agg(json_build_object(
             'mes', mes,
             'pub_inf', pub_inf, 'pub_cur', pub_cur,
             'aux_inf', aux_inf, 'aux_hor', aux_hor, 'aux_cur', aux_cur,
             'reg_inf', reg_inf, 'reg_hor', reg_hor, 'reg_cur', reg_cur
           ) order by mes), '[]'::json)
    from (
      select mes,
        count(*) filter (where tipo = 'publicador') as pub_inf,
        coalesce(sum(cursos) filter (where tipo = 'publicador'), 0) as pub_cur,
        count(*) filter (where tipo = 'auxiliar') as aux_inf,
        coalesce(sum(horas) filter (where tipo = 'auxiliar'), 0) as aux_hor,
        coalesce(sum(cursos) filter (where tipo = 'auxiliar'), 0) as aux_cur,
        count(*) filter (where tipo = 'regular') as reg_inf,
        coalesce(sum(horas) filter (where tipo = 'regular'), 0) as reg_hor,
        coalesce(sum(cursos) filter (where tipo = 'regular'), 0) as reg_cur
      from informes
      where participo
        and mes between make_date(p_anio - 1, 9, 1) and make_date(p_anio, 8, 1)
      group by mes
    ) t
  );
end $$;

-- S-10 (análisis anual): activos, inactivos y reactivados por persona, y asistencia promedio.
-- Año N = sep N-1 … ago N. "Informar" = informe con participo; un mes sin informe cuenta como no participó.
-- Racha = meses seguidos sin informar que terminan en cada mes (se cuenta desde el primer informe de la persona).
-- Inactivo = el mes en que la racha llega a 6 (así no cuenta a quien ya era inactivo de años pasados).
-- Reactivado = informa en un mes del año con racha previa >= 6. Activo = informó entre marzo y agosto.
-- Solo meses cerrados: hasta mes_informe() - 1 mes. Confiable desde el año 2027 (el historial empieza en sep 2025).
create or replace function s10_anio(p_anio int)
returns table(pid bigint, nombre text, evento text, mes date)
language plpgsql security definer set search_path = public stable as
$$
#variable_conflict use_column
declare
  ini date := make_date(p_anio - 1, 9, 1);
  fin date := least(make_date(p_anio, 8, 1),
                    (mes_informe() - interval '1 month')::date);
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  return query
  with base as (
    select p.id as id, p.nombre as nom, m::date as mm,
           coalesce(i.participo, false) as part
    from publicadores p
    cross join lateral generate_series(
      (select min(x.mes) from informes x where x.publicador_id = p.id)::timestamp,
      fin::timestamp, interval '1 month') m
    left join informes i on i.publicador_id = p.id and i.mes = m::date
  ),
  n1 as (select *, row_number() over (partition by id order by mm) as rn from base),
  n2 as (select *, max(case when part then rn end)
                   over (partition by id order by mm) as lp from n1),
  n3 as (select *, rn - coalesce(lp, 0) as racha from n2),
  n4 as (select *, lag(racha) over (partition by id order by mm) as racha_ant from n3)
  select id, nom, 'inactivo'::text, mm from n4
    where racha = 6 and mm between ini and fin
  union all
  select id, nom, 'reactivado'::text, mm from n4
    where part and coalesce(racha_ant, 0) >= 6 and mm between ini and fin
  union all
  select id, nom, 'activo'::text, max(mm) from n4
    where part and mm between make_date(p_anio, 3, 1) and fin
    group by id, nom
  order by 3, 2;
end $$;

-- Asistencia S-10: suma de los promedios mensuales (S-3) por tipo, entre 12.
create or replace function s10_asistencia(p_anio int)
returns json
language plpgsql security definer set search_path = public stable as
$$
declare
  ini date := make_date(p_anio - 1, 9, 1);
  fin date := make_date(p_anio, 8, 31);
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  return (
    select json_build_object(
      'fin_semana',   round(coalesce(sum(prom) filter (where tipo = 'fin_semana'), 0) / 12.0),
      'entre_semana', round(coalesce(sum(prom) filter (where tipo = 'entre_semana'), 0) / 12.0),
      'meses_fin',    count(*) filter (where tipo = 'fin_semana'),
      'meses_entre',  count(*) filter (where tipo = 'entre_semana'))
    from (
      select tipo, date_trunc('month', fecha)::date as m, round(avg(asistencia)) as prom
      from reuniones where fecha between ini and fin
      group by tipo, date_trunc('month', fecha)::date
    ) t);
end $$;

-- Datos manuales del S-10 (sordos, ciegos, encarcelados, territorios)
create table s10_manual (
  anio int primary key,
  sordos int not null default 0,
  ciegos int not null default 0,
  encarcelados int not null default 0,
  territorios int not null default 0,
  sin_abarcar int not null default 0
);
alter table s10_manual enable row level security;
create policy s10_manual_admin on s10_manual for all to authenticated
  using (es_admin()) with check (es_admin());
-- (Si todavía existe inactivos_anio en la base: drop function inactivos_anio(int);)

-- ---------- RLS ----------
alter table grupos       enable row level security;
alter table publicadores enable row level security;
alter table informes     enable row level security;
alter table usuarios     enable row level security;
alter table reuniones    enable row level security;
alter table informe_s1   enable row level security;

create policy "admin todo" on grupos       for all using (es_admin()) with check (es_admin());
create policy "admin todo" on publicadores for all using (es_admin()) with check (es_admin());
create policy "admin todo" on informes     for all using (es_admin()) with check (es_admin());
create policy "admin todo" on usuarios     for all using (es_admin()) with check (es_admin());
create policy "admin todo" on reuniones    for all using (es_admin()) with check (es_admin());
create policy "admin todo" on informe_s1   for all using (es_admin()) with check (es_admin());

-- Cualquier rol lee su propia fila (la app la usa para saber el rol)
create policy "anciano ve su perfil" on usuarios for select using (id = auth.uid());

-- Rol 'asistencia': solo reuniones del mes actual y del anterior
create policy "asistencia registra" on reuniones for all
  using (es_asistencia()
         and fecha >= (date_trunc('month', hoy_local()) - interval '1 month')::date)
  with check (es_asistencia()
         and fecha >= (date_trunc('month', hoy_local()) - interval '1 month')::date
         and fecha <= hoy_local() + 1);

-- Los ancianos NO tienen políticas sobre grupos, publicadores ni informes:
-- leen todo a través de tablero_mes().

-- ---------- Permisos de ejecución ----------
revoke all on function lista_publicadores() from public;
revoke all on function enviar_informe(bigint,boolean,int,int,boolean,text) from public;
grant execute on function lista_publicadores() to anon, authenticated;
grant execute on function enviar_informe(bigint,boolean,int,int,boolean,text) to anon, authenticated;
grant execute on function mes_informe() to anon, authenticated;

revoke all on function tablero_mes(date) from public, anon;
revoke all on function resumen_s1(date) from public, anon;
revoke all on function totales_anio(int) from public, anon;
revoke all on function s10_anio(int), s10_asistencia(int) from public, anon;
grant execute on function tablero_mes(date) to authenticated;
grant execute on function resumen_s1(date) to authenticated;
grant execute on function totales_anio(int) to authenticated;
grant execute on function s10_anio(int), s10_asistencia(int) to authenticated;

grant select, insert, update, delete on reuniones, informe_s1, s10_manual to authenticated;

-- ---------- Alta de usuarios (después de crearlos en Authentication → Users) ----------
-- insert into usuarios (id, rol, grupo_id)
-- select u.id, 'anciano', g.id from auth.users u, grupos g
-- where lower(u.email) = lower('CORREO') and g.nombre = 'Grupo 1';
-- (rol 'asistencia' y 'administrador' no llevan grupo)

-- ---------- Tablas temporales de importación (borrar cuando todo esté verificado) ----------
-- drop table if exists publicadores_import, informes_import, historial_import;

-- ---------- Programa de las reuniones ----------
-- Se llena subiendo el EPUB del cuaderno (entre semana) desde la pestaña Programa.
-- 'fin_semana' queda previsto para La Atalaya y el discurso público.
create table programa_semanas (
  semana date not null,                       -- primer día de la semana (lunes)
  reunion text not null check (reunion in ('entre_semana', 'fin_semana')),
  encabezado text,                            -- ej. lectura de la Biblia de la semana
  color text,                                 -- fin de semana: color del tema de La Atalaya (#rrggbb)
  primary key (semana, reunion)
);
create table programa_partes (
  semana date not null,
  reunion text not null,
  orden int not null,
  seccion text not null,                      -- apertura, tesoros, maestros, vida, cierre
  numero int,
  titulo text not null,
  minutos int,
  detalle text,
  tipo text not null,                         -- cancion, intro, tesoro, lectura, asignacion, discurso, vida, estudio, conclusion
  requiere_ayudante boolean not null default false,
  asignado_id bigint references publicadores(id) on delete set null,
  ayudante_id bigint references publicadores(id) on delete set null,
  asignado_texto text,                        -- orador del discurso público (texto libre; puede ser visitante)
  primary key (semana, reunion, orden),
  foreign key (semana, reunion) references programa_semanas(semana, reunion) on delete cascade
);
-- Roles de apoyo de cada reunión (acomodadores, plataforma, micrófonos); los desempeñan hermanos
create table programa_apoyo (
  semana date not null,
  reunion text not null,
  rol text not null check (rol in ('puerta', 'auditorio', 'plataforma', 'mic_izq', 'mic_der')),
  asignado_id bigint references publicadores(id) on delete set null,
  primary key (semana, reunion, rol),
  foreign key (semana, reunion) references programa_semanas(semana, reunion) on delete cascade
);
alter table programa_apoyo enable row level security;
create policy programa_apoyo_admin on programa_apoyo for all to authenticated
  using (es_admin()) with check (es_admin());
grant select, insert, update, delete on programa_apoyo to authenticated;

alter table programa_semanas enable row level security;
alter table programa_partes enable row level security;
create policy programa_semanas_admin on programa_semanas for all to authenticated
  using (es_admin()) with check (es_admin());
create policy programa_partes_admin on programa_partes for all to authenticated
  using (es_admin()) with check (es_admin());
grant select, insert, update, delete on programa_semanas, programa_partes to authenticated;

-- Si programa_semanas ya existía sin la columna del color:
-- alter table programa_semanas add column if not exists color text;

-- Si programa_partes ya existía sin la columna del orador:
-- alter table programa_partes add column if not exists asignado_texto text;

-- Ancianos: ven el programa pero no lo editan (solo el administrador escribe)
create policy programa_semanas_ver on programa_semanas for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol = 'anciano'));
create policy programa_partes_ver on programa_partes for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol = 'anciano'));
create policy programa_apoyo_ver on programa_apoyo for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol = 'anciano'));

-- Nombres para el programa: los ancianos no leen la tabla publicadores, solo esta lista
create or replace function programa_publicadores()
returns table (id bigint, nombre text, nombre_comun text, sexo text, privilegio text)
language sql security definer set search_path = public as $$
  select p.id, p.nombre, p.nombre_comun, p.sexo, p.privilegio
  from publicadores p
  where p.activo
    and exists (select 1 from usuarios u where u.id = auth.uid() and u.rol in ('administrador','anciano'))
$$;
revoke all on function programa_publicadores() from public, anon;
grant execute on function programa_publicadores() to authenticated;

-- Quién edita el programa: el administrador y los ancianos marcados con edita_programa
alter table usuarios add column if not exists edita_programa boolean not null default false;
create or replace function puede_editar_programa() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from usuarios where id = auth.uid()
     and (rol = 'administrador' or (rol = 'anciano' and edita_programa))) $$;
drop policy if exists programa_semanas_admin on programa_semanas;
drop policy if exists programa_partes_admin on programa_partes;
drop policy if exists programa_apoyo_admin on programa_apoyo;
create policy programa_semanas_editar on programa_semanas for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
create policy programa_partes_editar on programa_partes for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
create policy programa_apoyo_editar on programa_apoyo for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
-- Para dar permiso a un anciano: update usuarios set edita_programa = true where id = '<uuid del usuario>';

-- Ajustes por semana (valen para las dos reuniones): cancelación por asamblea, visita del
-- superintendente de circuito y grupo de aseo / hospitalidad si se cambia a mano
create table programa_ajustes (
  semana date primary key,
  cancelada boolean not null default false,
  visita_sc boolean not null default false,
  aseo_grupo bigint references grupos(id) on delete set null,
  hospi_grupo bigint references grupos(id) on delete set null
);
-- Punto de partida de la rotación de grupos: en qué semana le tocó a qué grupo
create table programa_rotacion (
  tipo text primary key check (tipo in ('aseo', 'hospitalidad')),
  semana date not null,
  grupo_id bigint not null references grupos(id) on delete cascade
);
alter table programa_ajustes enable row level security;
alter table programa_rotacion enable row level security;
create policy programa_ajustes_editar on programa_ajustes for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
create policy programa_rotacion_editar on programa_rotacion for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
create policy programa_ajustes_ver on programa_ajustes for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol = 'anciano'));
create policy programa_rotacion_ver on programa_rotacion for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol = 'anciano'));
grant select, insert, update, delete on programa_ajustes, programa_rotacion to authenticated;

-- Lista de grupos para el programa (los ancianos no leen la tabla grupos)
create or replace function programa_grupos() returns table (id bigint, nombre text)
language sql security definer set search_path = public as $$
  select g.id, g.nombre from grupos g
  where exists (select 1 from usuarios u where u.id = auth.uid() and u.rol in ('administrador','anciano'))
$$;
revoke all on function programa_grupos() from public, anon;
grant execute on function programa_grupos() to authenticated;
-- Ejemplo (semana del 9 de nov. de 2026: aseo Grupo 2, hospitalidad Grupo 3):


-- Título y minutos cambiados a mano (se conservan si se vuelve a subir el EPUB)
alter table programa_partes add column if not exists titulo_manual text;
alter table programa_partes add column if not exists minutos_manual int;

-- ---------- Cuentas ligadas a un publicador (para "Mis asignaciones") ----------
alter table usuarios add column if not exists publicador_id bigint references publicadores(id) on delete set null;

-- Lista de cuentas con su correo (solo administrador; el correo vive en auth.users)
create or replace function cuentas_lista()
returns table (id uuid, correo text, rol text, grupo_id bigint, edita_programa boolean, publicador_id bigint)
language sql security definer set search_path = public stable as $$
  select u.id, a.email::text, u.rol, u.grupo_id, u.edita_programa, u.publicador_id
  from usuarios u join auth.users a on a.id = u.id
  where es_admin()
  order by a.email
$$;
revoke all on function cuentas_lista() from public, anon;
grant execute on function cuentas_lista() to authenticated;

-- Ligar (o desligar, con null) una cuenta a un publicador (solo administrador)
create or replace function ligar_cuenta(p_usuario uuid, p_publicador bigint)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  update usuarios set publicador_id = p_publicador where id = p_usuario;
end $$;
revoke all on function ligar_cuenta(uuid, bigint) from public, anon;
grant execute on function ligar_cuenta(uuid, bigint) to authenticated;

-- ---------- Día de las reuniones (0 = lunes … 6 = domingo, contado desde el lunes de la semana) ----------
-- Día habitual de cada reunión (si no hay fila: martes y domingo)
create table if not exists programa_dias (
  reunion text primary key check (reunion in ('entre_semana', 'fin_semana')),
  dia smallint not null check (dia between 0 and 6)
);
insert into programa_dias (reunion, dia) values ('entre_semana', 1), ('fin_semana', 6) on conflict (reunion) do nothing;
alter table programa_dias enable row level security;
drop policy if exists programa_dias_editar on programa_dias;
create policy programa_dias_editar on programa_dias for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
drop policy if exists programa_dias_ver on programa_dias;
create policy programa_dias_ver on programa_dias for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol = 'anciano'));
grant select, insert, update, delete on programa_dias to authenticated;
-- Día de una semana en particular, si esa semana la reunión cambia de día (null = el habitual)
alter table programa_semanas add column if not exists dia smallint check (dia between 0 and 6);

-- ---------- Registro de publicadores y cuentas ligadas ----------
-- Rol nuevo 'publicador'. Toda cuenta ligada a un publicador (usuarios.publicador_id) puede LEER el
-- programa; nada más. El registro NO usa el alta pública de Supabase (sigue apagada): lo hace la función
-- registrar_publicador, que pide el código de registro y deja la cuenta pendiente hasta que un
-- administrador la liga en la pestaña Cuentas.

-- 1. Rol permitido y datos del registro
alter table usuarios drop constraint if exists usuarios_rol_check;
alter table usuarios add constraint usuarios_rol_check
  check (rol in ('administrador','anciano','asistencia','publicador'));
alter table usuarios add column if not exists nombre_registro text;
alter table usuarios add column if not exists registrado timestamptz;

-- 2. Ajustes de la app (hoy: el código de registro). Solo el administrador los lee y cambia.
create table if not exists ajustes_app (
  clave text primary key,
  valor text
);
alter table ajustes_app enable row level security;
drop policy if exists ajustes_app_admin on ajustes_app;
create policy ajustes_app_admin on ajustes_app for all to authenticated
  using (es_admin()) with check (es_admin());
grant select, insert, update, delete on ajustes_app to authenticated;

-- 3. ¿La cuenta que llama está ligada a un publicador?
create or replace function cuenta_ligada() returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from usuarios where id = auth.uid() and publicador_id is not null) $$;
revoke all on function cuenta_ligada() from public, anon;
grant execute on function cuenta_ligada() to authenticated;

-- 4. Lectura del programa para las cuentas ligadas (solo select)
drop policy if exists programa_semanas_ligada on programa_semanas;
create policy programa_semanas_ligada on programa_semanas for select to authenticated using (cuenta_ligada());
drop policy if exists programa_partes_ligada on programa_partes;
create policy programa_partes_ligada on programa_partes for select to authenticated using (cuenta_ligada());
drop policy if exists programa_apoyo_ligada on programa_apoyo;
create policy programa_apoyo_ligada on programa_apoyo for select to authenticated using (cuenta_ligada());
drop policy if exists programa_ajustes_ligada on programa_ajustes;
create policy programa_ajustes_ligada on programa_ajustes for select to authenticated using (cuenta_ligada());
drop policy if exists programa_rotacion_ligada on programa_rotacion;
create policy programa_rotacion_ligada on programa_rotacion for select to authenticated using (cuenta_ligada());
drop policy if exists programa_dias_ligada on programa_dias;
create policy programa_dias_ligada on programa_dias for select to authenticated using (cuenta_ligada());

-- 5. Nombres y grupos para el programa. Administrador y ancianos reciben lo de siempre; las demás
--    cuentas ligadas, solo el nombre que sale en el programa (sin sexo ni privilegio).
create or replace function programa_publicadores()
returns table (id bigint, nombre text, nombre_comun text, sexo text, privilegio text)
language sql security definer set search_path = public as $$
  select p.id, p.nombre, p.nombre_comun, p.sexo, p.privilegio
  from publicadores p
  where p.activo
    and exists (select 1 from usuarios u where u.id = auth.uid() and u.rol in ('administrador','anciano'))
  union all
  select p.id, coalesce(nullif(trim(p.nombre_comun), ''), p.nombre), p.nombre_comun, null::text, null::text
  from publicadores p
  where p.activo
    and cuenta_ligada()
    and not exists (select 1 from usuarios u where u.id = auth.uid() and u.rol in ('administrador','anciano'))
$$;
revoke all on function programa_publicadores() from public, anon;
grant execute on function programa_publicadores() to authenticated;

create or replace function programa_grupos() returns table (id bigint, nombre text)
language sql security definer set search_path = public as $$
  select g.id, g.nombre from grupos g
  where exists (select 1 from usuarios u where u.id = auth.uid() and u.rol in ('administrador','anciano'))
     or cuenta_ligada()
$$;
revoke all on function programa_grupos() from public, anon;
grant execute on function programa_grupos() to authenticated;

-- Grupo del publicador ligado a la cuenta (para el aseo y la hospitalidad en Mis asignaciones)
create or replace function mi_grupo_programa() returns bigint
language sql security definer set search_path = public stable as $$
  select p.grupo_id from usuarios u join publicadores p on p.id = u.publicador_id where u.id = auth.uid()
$$;
revoke all on function mi_grupo_programa() from public, anon;
grant execute on function mi_grupo_programa() to authenticated;

-- 6. Registro. La llama la página /registro sin sesión. Crea la cuenta (teléfono + contraseña) y su fila
--    'publicador' SIN ligar: no ve nada hasta que un administrador la liga. Devuelve un texto:
--    ok, codigo_invalido, datos_invalidos, ya_existe o lleno.
create or replace function registrar_publicador(p_nombre text, p_telefono text, p_clave text, p_codigo text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_codigo text;
  v_tel text := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
  v_nombre text := trim(coalesce(p_nombre, ''));
  v_correo text;
  v_id uuid := gen_random_uuid();
begin
  select valor into v_codigo from ajustes_app where clave = 'registro_codigo';
  if coalesce(trim(v_codigo), '') = '' or coalesce(p_codigo, '') <> v_codigo then
    perform pg_sleep(1);                      -- frena a quien pruebe códigos
    return 'codigo_invalido';
  end if;
  if v_tel !~ '^\d{8,15}$' or length(v_nombre) not between 3 and 80
     or length(coalesce(p_clave, '')) not between 6 and 72 then
    return 'datos_invalidos';
  end if;
  -- tope de cuentas pendientes, para que nadie llene la lista
  if (select count(*) from usuarios where rol = 'publicador' and publicador_id is null) >= 30 then
    return 'lleno';
  end if;
  v_correo := v_tel || '@telefono.congregacion.invalid';   -- correo interno; no existe ni recibe nada
  if exists (select 1 from auth.users where email = v_correo) then
    return 'ya_existe';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_correo,
    extensions.crypt(p_clave, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_correo, 'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now());
  insert into usuarios (id, rol, nombre_registro, registrado) values (v_id, 'publicador', v_nombre, now());
  return 'ok';
end $$;
revoke all on function registrar_publicador(text, text, text, text) from public;
grant execute on function registrar_publicador(text, text, text, text) to anon, authenticated;

-- 7. Pestaña Cuentas (solo administrador)
drop function if exists cuentas_lista();
create function cuentas_lista()
returns table (id uuid, correo text, rol text, grupo_id bigint, edita_programa boolean, publicador_id bigint,
               nombre_registro text, registrado timestamptz)
language sql security definer set search_path = public stable as $$
  select u.id, a.email::text, u.rol, u.grupo_id, u.edita_programa, u.publicador_id, u.nombre_registro, u.registrado
  from usuarios u join auth.users a on a.id = u.id
  where es_admin()
  order by a.email
$$;
revoke all on function cuentas_lista() from public, anon;
grant execute on function cuentas_lista() to authenticated;

-- Borrar una cuenta registrada (solo las de rol 'publicador'; nunca las de administrador, anciano o asistencia)
create or replace function borrar_cuenta(p_usuario uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  if not exists (select 1 from usuarios where id = p_usuario and rol = 'publicador') then
    raise exception 'Solo se pueden borrar cuentas de publicador';
  end if;
  delete from auth.users where id = p_usuario;   -- borra también su fila en usuarios (on delete cascade)
end $$;
revoke all on function borrar_cuenta(uuid) from public, anon;
grant execute on function borrar_cuenta(uuid) to authenticated;

-- Poner una contraseña nueva a una cuenta de publicador que la olvidó
create or replace function cambiar_clave_cuenta(p_usuario uuid, p_clave text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  if not exists (select 1 from usuarios where id = p_usuario and rol = 'publicador') then
    raise exception 'Solo se puede cambiar la contraseña de cuentas de publicador';
  end if;
  if length(coalesce(p_clave, '')) not between 6 and 72 then
    raise exception 'La contraseña debe tener entre 6 y 72 caracteres';
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_clave, extensions.gen_salt('bf')), updated_at = now()
  where id = p_usuario;
end $$;
revoke all on function cambiar_clave_cuenta(uuid, text) from public, anon;
grant execute on function cambiar_clave_cuenta(uuid, text) to authenticated;

-- ---------- Salidas de discursantes locales ----------
-- Discursos que los ancianos y siervos de la congregación dan en otras congregaciones. Varias por semana.
-- Solo las ven el administrador y los ancianos (no las cuentas de publicador ni de asistencia);
-- las editan quienes editan el programa. No salen en la hoja para imprimir.
create table if not exists programa_salidas (
  id bigint generated always as identity primary key,
  semana date not null,                                   -- lunes de la semana del programa
  orador_id bigint references publicadores(id) on delete set null,
  bosquejo int check (bosquejo between 1 and 999),
  congregacion text check (length(congregacion) <= 120),
  salon text check (length(salon) <= 300),                -- dirección o enlace del mapa
  fecha date,
  hora time
);
create index if not exists programa_salidas_semana on programa_salidas (semana);
alter table programa_salidas enable row level security;
drop policy if exists programa_salidas_editar on programa_salidas;
create policy programa_salidas_editar on programa_salidas for all to authenticated
  using (puede_editar_programa()) with check (puede_editar_programa());
drop policy if exists programa_salidas_ver on programa_salidas;
create policy programa_salidas_ver on programa_salidas for select to authenticated
  using (exists (select 1 from usuarios where id = auth.uid() and rol in ('administrador','anciano')));
grant select, insert, update, delete on programa_salidas to authenticated;

-- ---------- Notificaciones: recordatorio un día antes ----------
-- 1) Configuración: llaves de las notificaciones (las crea la función "recordatorios" la primera vez)
--    y un secreto para que solo la tarea programada pueda llamarla. Nadie de la app puede leer esta tabla.
create table if not exists notif_config (
  id int primary key default 1 check (id = 1),
  vapid_publica text,
  vapid_privada text,
  secreto_cron text not null default encode(extensions.gen_random_bytes(24), 'hex')
);
insert into notif_config (id) values (1) on conflict (id) do nothing;
alter table notif_config enable row level security;
revoke all on notif_config from anon, authenticated;

-- 2) Teléfonos que activaron los avisos (uno por navegador). Nadie lee la tabla directo; todo pasa por funciones.
create table if not exists notif_suscripciones (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  creada timestamptz not null default now()
);
alter table notif_suscripciones enable row level security;
revoke all on notif_suscripciones from anon, authenticated;

-- 3) Avisos ya mandados (para no repetir si la tarea corre dos veces el mismo día)
create table if not exists notif_enviadas (
  user_id uuid not null references auth.users(id) on delete cascade,
  fecha date not null,
  primary key (user_id, fecha)
);
alter table notif_enviadas enable row level security;
revoke all on notif_enviadas from anon, authenticated;

-- Llave pública para que el teléfono se suscriba (es pública por diseño)
create or replace function notif_llave_publica() returns text
language sql security definer set search_path = public stable as
$$ select vapid_publica from notif_config where id = 1 $$;
revoke all on function notif_llave_publica() from public, anon;
grant execute on function notif_llave_publica() to authenticated;

-- Guardar / quitar la suscripción del teléfono de la cuenta que llama
create or replace function notif_guardar(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) not between 40 and 200
     or length(p_auth) not between 10 and 100 then
    raise exception 'Datos de suscripción inválidos';
  end if;
  insert into notif_suscripciones (endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, creada = now();
  -- máximo 5 teléfonos por cuenta: se quitan los más viejos
  delete from notif_suscripciones where endpoint in (
    select endpoint from notif_suscripciones where user_id = auth.uid() order by creada desc offset 5);
end $$;
revoke all on function notif_guardar(text, text, text) from public, anon;
grant execute on function notif_guardar(text, text, text) to authenticated;

create or replace function notif_quitar(p_endpoint text) returns void
language sql security definer set search_path = public as
$$ delete from notif_suscripciones where endpoint = p_endpoint and user_id = auth.uid() $$;
revoke all on function notif_quitar(text) from public, anon;
grant execute on function notif_quitar(text) to authenticated;

-- Lo que le toca mañana a cada cuenta ligada (zona horaria configurable). Mismas reglas que la pantalla:
-- semanas canceladas no cuentan; con visita del superintendente cambian el lector y el discurso;
-- la parte opcional de capitán puede aparecer en el programa de fin de semana. Solo la usa la función "recordatorios".
create or replace function recordatorios_manana(p_fecha date default null)
returns table (user_id uuid, fecha date, cuerpo text)
language sql security definer set search_path = public stable as $$
with f as (select coalesce(p_fecha, public.hoy_local() + 1) as d),
reun as (
  select s.semana, s.reunion, coalesce(a.visita_sc, false) as visita
  from programa_semanas s
  cross join f
  left join programa_dias pd on pd.reunion = s.reunion
  left join programa_ajustes a on a.semana = s.semana
  where s.semana + coalesce(s.dia, pd.dia, case s.reunion when 'entre_semana' then 1 else 6 end) = f.d
    and not coalesce(a.cancelada, false)
),
partes as (
  select r.reunion, r.visita, r.semana, p.orden, p.tipo, p.requiere_ayudante, p.asignado_id, p.ayudante_id,
         coalesce(nullif(p.titulo_manual, ''), p.titulo) as titulo
  from reun r join programa_partes p on p.semana = r.semana and p.reunion = r.reunion
  where p.orden <> 102 and p.orden <> 90
    and not (p.orden in (101, 103) and not (r.reunion = 'fin_semana' and r.visita))
    and (p.orden <> 95 or public.capitan_servicio_activo())
    and not (p.tipo = 'lector' and (r.reunion = 'entre_semana' or r.visita))
    and not (r.reunion = 'fin_semana' and r.visita and p.tipo = 'publico' and p.orden < 90)
    and not (r.reunion = 'entre_semana' and r.visita and p.tipo = 'estudio')  -- pasa a ser el discurso del superintendente
),
items as (
  select asignado_id as pub, 1 as o, case when tipo = 'lector' then 'Lector de La Atalaya' else titulo end as t
  from partes where asignado_id is not null
  union all
  select ayudante_id, 2, 'Ayudante: ' || titulo from partes where ayudante_id is not null and requiere_ayudante
  union all
  select ayudante_id, 3, 'Lector del estudio bíblico' from partes
  where ayudante_id is not null and tipo = 'estudio' and not visita
  union all
  select ap.asignado_id, 4, case ap.rol when 'puerta' then 'Acomodador (puerta)' when 'auditorio' then 'Acomodador (auditorio)'
                                       when 'plataforma' then 'Plataforma' when 'mic_izq' then 'Micrófono izquierdo'
                                       else 'Micrófono derecho' end
  from reun r join programa_apoyo ap on ap.semana = r.semana and ap.reunion = r.reunion
  where ap.asignado_id is not null
  union all
  select sa.orador_id, 5, 'Discurso en ' || coalesce(nullif(sa.congregacion, ''), 'otra congregación')
         || coalesce(' a las ' || to_char(sa.hora, 'HH24:MI'), '')
  from programa_salidas sa cross join f
  where sa.orador_id is not null and coalesce(sa.fecha, sa.semana + 6) = f.d
)
select u.id, (select d from f), string_agg(i.t, ' · ' order by i.o, i.t)
from items i join usuarios u on u.publicador_id = i.pub
group by u.id
$$;
revoke all on function recordatorios_manana(date) from public, anon, authenticated;

-- La tarea programada es opcional. Consulta docs/notificaciones-cron.sql para configurarla.

-- ---------- Animaciones de la encuesta ----------
-- Mes en que el publicador fue a la Escuela del Servicio de Precursor. Solo en el informe de ese mes
-- le sale la animación de la escuela. No tiene pantalla: el administrador lo pone con SQL.
alter table publicadores add column if not exists escuela_mes date;

-- enviar_informe ahora devuelve "código;sexo;escuela", p. ej. "ok_regular;m;" u "ok;h;escuela".
-- Códigos de respuesta: ok, ok_regular, ok_auxiliar, ya_enviado y no_existe.
create or replace function enviar_informe(p_id bigint, p_participo boolean, p_cursos integer, p_horas integer, p_aux boolean, p_comentarios text)
returns text
language plpgsql security definer set search_path = public as $$
declare m date := mes_informe(); prec text; sx text; esc date; codigo text;
begin
  select precursor, sexo, escuela_mes into prec, sx, esc from publicadores where id = p_id and activo;
  if not found then
    return 'no_existe';
  end if;
  if exists (select 1 from informes where publicador_id = p_id and mes = m) then
    return 'ya_enviado';
  end if;
  insert into informes (publicador_id, mes, participo, cursos, horas, precursor_auxiliar, comentarios)
  values (p_id, m,
          p_participo or p_aux or coalesce(p_cursos,0) > 0 or coalesce(p_horas,0) > 0,
          greatest(coalesce(p_cursos,0),0),
          greatest(coalesce(p_horas,0),0),
          coalesce(p_aux,false),
          nullif(left(trim(coalesce(p_comentarios,'')), 300), ''));
  codigo := case when coalesce(p_aux,false) then 'ok_auxiliar'
                 when prec in ('regular','especial') then 'ok_regular'
                 else 'ok' end;
  return codigo || ';' || case when sx = 'mujer' then 'm' else 'h' end || ';' || case when esc = m then 'escuela' else '' end;
end $$;
