# Guía de instalación y despliegue

Esta guía crea una instalación separada para una congregación. Cada instalación debe tener su propio proyecto de Supabase y sus propias variables de entorno.

## 1. Requisitos

- Cuenta de GitHub.
- Cuenta de Supabase.
- Cuenta de Vercel.
- Node.js 22 LTS o posterior y npm para desarrollo local.
- Supabase CLI solo si vas a activar los recordatorios push.

## 2. Crear el proyecto de Supabase

1. En Supabase, crea un proyecto nuevo para tu congregación.
2. Guarda el **Project Reference ID**, la URL del proyecto y la clave **Publishable**.
3. Abre **SQL Editor → New query**.
4. Copia todo el contenido de `docs/esquema.sql` y ejecútalo una sola vez en la base de datos recién creada.

**Importante:** `docs/esquema.sql` es el esquema inicial para una base vacía. No lo ejecutes sobre la base de producción de otra congregación ni lo vuelvas a ejecutar encima de una instalación existente: contiene instrucciones de creación de tablas y no es una migración de actualización.

### Configurar la zona horaria

La base usa una zona horaria configurable. En SQL Editor, ejecuta:

```sql
update public.app_config
set timezone = 'America/Mexico_City'
where id = true;
```

Cambia `America/Mexico_City` por una zona IANA apropiada para la congregación (por ejemplo, `America/Bogota`, `America/Lima` o `Europe/Madrid`). Todos los dispositivos que usen la aplicación también deben tener configurada la hora local correcta.

### Parte opcional de capitán de servicio

Esta parte viene desactivada por defecto para no imponer una costumbre local. Si la congregación la utiliza, habilítala:

```sql
update public.app_config
set capitan_servicio = true
where id = true;
```

Para desactivarla de nuevo, cambia el valor a `false`.

### Crear el primer administrador

1. En Supabase, entra a **Authentication → Users → Add user**.
2. Crea la cuenta del administrador con su correo y contraseña.
3. Copia el UUID de esa cuenta.
4. En SQL Editor, sustituye el UUID del siguiente ejemplo y ejecútalo:

```sql
insert into public.usuarios (id, rol)
values ('UUID_DEL_USUARIO', 'administrador');
```

Después entra en la aplicación con ese correo y contraseña. Desde el módulo administrativo podrás crear grupos, registrar publicadores y gestionar las cuentas.

## 3. Configurar el frontend

En Supabase, abre **Project Settings → API** y copia:

- Project URL.
- Publishable key (puede comenzar con `sb_publishable_`).

En el repositorio, crea un archivo local llamado `.env.local` a partir de `.env.example`:

```env
VITE_SUPABASE_URL=https://TU-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TU_CLAVE
```

No subas `.env.local` a GitHub. Las variables que comienzan con `VITE_` se incluyen en el código del navegador; solo deben contener la URL y la clave publicable. **Nunca pongas la clave `service_role` en el frontend, en Vercel ni en este repositorio.**

### Probar localmente (opcional)

En la carpeta del proyecto:

```bash
npm ci
npm run dev
```

Para comprobar la compilación:

```bash
npm run build
```

Vite mostrará la dirección local en la terminal.

## 4. Desplegar en Vercel

1. En Vercel, elige **Add New → Project** y conecta el repositorio de GitHub.
2. Selecciona el proyecto. Vercel detecta Vite automáticamente.
3. Comprueba estos ajustes:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm ci`
4. En **Settings → Environment Variables**, agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Guarda las variables y despliega.

Cada vez que se integre un cambio a la rama principal, Vercel podrá generar un nuevo despliegue.

### Configurar las URL de Auth

En Supabase, abre **Authentication → URL Configuration**:

- Define **Site URL** con el dominio que Vercel asignó a la aplicación.
- Añade ese dominio a **Redirect URLs**.
- Si usas un dominio propio, añade también ese dominio y su variante HTTPS.

## 5. Configurar grupos, publicadores y cuentas

Después de entrar como administrador:

1. Crea los grupos de servicio.
2. Registra los publicadores y completa solo los datos necesarios para las funciones que utilizarás.
3. En el módulo **Cuentas**, configura el código que permitirá el registro de cuentas de publicador.
4. Comparte el enlace de registro generado únicamente con las personas a quienes corresponda.
5. Cuando alguien se registre, la cuenta queda pendiente hasta que el administrador la vincule con su ficha.

La ruta de la encuesta de informes es `/encuesta`; la de registro es `/registro?c=CODIGO`. La encuesta no requiere iniciar sesión y se diseñó para distribuirse de manera controlada. Que un enlace se comparta de forma privada no equivale a autenticar a la persona que lo abre.

## 6. Catálogos de canciones y discursos

Por motivos de derechos y para no redistribuir listas internas, `src/catalogos.ts` contiene mapas vacíos. Las pantallas siguen funcionando, pero no mostrarán automáticamente el título asociado a cada número hasta que el administrador añada sus propios datos.

Completa únicamente títulos o catálogos que tu congregación tenga derecho a utilizar. No copies archivos internos de terceros al repositorio público.

## 7. Recordatorios push (opcional)

El resto de la aplicación funciona sin notificaciones push. Omite esta sección si no vas a utilizar recordatorios.

### Desplegar la Edge Function

1. Instala la Supabase CLI siguiendo la documentación oficial.
2. Abre una terminal en la raíz del proyecto.
3. Ejecuta:

```bash
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase secrets set VAPID_SUBJECT="mailto:admin@tu-dominio.org"
supabase functions deploy recordatorios --no-verify-jwt
```

Sustituye el correo de ejemplo por una dirección de contacto válida del administrador de la instalación.

La función se despliega sin verificación JWT porque el trabajo programado la invoca con el encabezado secreto `x-secreto`. El código de la función comprueba ese secreto antes de procesar cualquier aviso. No elimines esa comprobación. Supabase proporciona al entorno de Edge Functions la clave de servicio; no la copies en el frontend ni en el repositorio.

### Programar el envío diario

1. Abre `docs/notificaciones-cron.sql`.
2. Sustituye `TU_PROJECT_REF` por el identificador de tu proyecto.
3. Revisa la expresión cron. El ejemplo está programado para las 19:00 de la zona de Ciudad de México (01:00 UTC); cámbialo para que corresponda a la hora local que deseas.
4. Ejecuta el archivo en Supabase SQL Editor después de desplegar la función.

La tabla `notif_config` genera un secreto aleatorio. El trabajo programado lo lee para enviar el encabezado `x-secreto`; la función lo compara antes de enviar avisos.

Activa las notificaciones desde la aplicación en un teléfono o tablet compatible y concede el permiso del navegador. Prueba primero con una cuenta y un dispositivo.

## 8. PWA y uso diario

Abre la aplicación desde el dominio HTTPS de Vercel en el teléfono o tablet. Usa **Añadir a pantalla de inicio** o **Instalar aplicación**, según el navegador. La app principal y la encuesta tienen manifiestos separados para que puedan instalarse como accesos directos distintos.

## 9. Seguridad, privacidad y mantenimiento

- Usa un proyecto Supabase independiente por congregación.
- No importes listados reales, informes, teléfonos, contraseñas ni cuentas de otra congregación.
- Limita el número de administradores y asigna roles con cuidado.
- No publiques secretos, archivos `.env`, claves VAPID privadas ni la clave `service_role`.
- Antes de poner datos reales, revisa las políticas RLS y los avisos de seguridad de Supabase en **Database → Advisors / Security**.
- Configura copias de seguridad y prueba que puedas restaurarlas.
- La función de encuesta admite envíos sin iniciar sesión; comparte su enlace únicamente con los publicadores correspondientes y comprende esa limitación antes de usarla con información real.
- El plan Free de Supabase puede pausar proyectos con poca actividad durante un periodo de siete días. La actividad de usuarios puede ayudar, pero no garantiza que no se pause; revisa las condiciones del plan antes de depender de la aplicación para tareas importantes.

## 10. Documentación oficial

- [Supabase: crear un proyecto](https://supabase.com/docs/guides/platform/projects)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: desplegar Edge Functions](https://supabase.com/docs/guides/functions/deploy)
- [Supabase: secretos de Edge Functions](https://supabase.com/docs/guides/functions/secrets)
- [Supabase: pausa de proyectos Free](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Vercel: desplegar proyectos Vite](https://vercel.com/docs/frameworks/frontend/vite)
