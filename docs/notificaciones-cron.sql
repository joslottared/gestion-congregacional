-- Recordatorios opcionales: ejecutar en SQL Editor DESPUÉS de desplegar
-- supabase/functions/recordatorios y configurar SUPABASE_SERVICE_ROLE_KEY
-- (inyectada automáticamente por Supabase) y VAPID_SUBJECT en Edge Functions.
--
-- ANTES DE EJECUTAR: reemplaza TU_PROJECT_REF con el Project Reference de esta instalación.
-- El horario de ejemplo es 01:00 UTC, equivalente a las 19:00 en Ciudad de México
-- durante el horario estándar. Ajusta la expresión cron a la zona horaria deseada.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid)
from cron.job
where jobname = 'recordatorios';

select cron.schedule(
  'recordatorios',
  '0 1 * * *',
  $cron$
    select net.http_post(
      url := 'https://TU_PROJECT_REF.supabase.co/functions/v1/recordatorios',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-secreto', (select secreto_cron from public.notif_config where id = 1)
      ),
      body := '{}'::jsonb
    );
  $cron$
);

-- Primera llamada: inicializa las llaves VAPID si aún no existen.
select net.http_post(
  url := 'https://TU_PROJECT_REF.supabase.co/functions/v1/recordatorios',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'x-secreto', (select secreto_cron from public.notif_config where id = 1)
  ),
  body := '{}'::jsonb
);
