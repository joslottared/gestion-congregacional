# Gestión Congregacional

Aplicación web instalable (PWA) para organizar tareas administrativas de una congregación: informes de servicio, programa de reuniones, asignaciones, asistencia, tarjetas e informes estadísticos.

- **Frontend:** React, TypeScript y Vite.
- **Backend:** Supabase (PostgreSQL, Auth, RLS y Edge Functions).
- **Despliegue recomendado:** Vercel.
- **Idioma inicial:** español.

Este proyecto es independiente y no es un producto oficial ni está afiliado a JW.org ni a ninguna entidad religiosa.

## Antes de instalar

Cada congregación debe crear **su propio proyecto de Supabase**. No uses la base de datos de otra congregación ni cargues aquí datos personales reales.

El repositorio incluye el esquema de base de datos, no una copia de una congregación: no se incluyen nombres, teléfonos, cuentas, informes ni asignaciones de personas.

Los catálogos de títulos de canciones y discursos se entregan vacíos en `src/catalogos.ts`. Se omitieron las listas que venían de archivos internos. Completa ese archivo únicamente con contenido que tengas derecho a utilizar.

## Puesta en marcha

Consulta la [guía de instalación y despliegue](docs/GUIA_DESPLIEGUE.md). Incluye la creación de Supabase, el primer administrador, las variables de entorno, Vercel y las notificaciones opcionales.

## Desarrollo local

Requisitos: Node.js 22 LTS o posterior y npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Configura en `.env.local` la URL de tu proyecto y su clave publicable de Supabase. Para compilar:

```bash
npm run build
```

No incluyas nunca una clave `service_role`, contraseñas, secretos de cron ni archivos `.env.local` en Git.

## Personalización

- Nombre e iconos de la PWA: `index.html` y `public/manifest-*.webmanifest`.
- Catálogos propios: `src/catalogos.ts`.
- Zona horaria de la congregación: tabla `public.app_config` (ver guía).
- Esquema inicial: `docs/esquema.sql`.
- Configuración opcional de avisos programados: `docs/notificaciones-cron.sql`.

## Privacidad y licencia

Cada instalación es responsabilidad de la congregación que la administra. Revisa permisos, políticas RLS, copias de seguridad y obligaciones locales de protección de datos antes de incorporar información real.

Este proyecto se distribuye bajo **PolyForm Noncommercial License 1.0.0** (consulta el archivo `LICENSE`). Puedes usarlo, estudiarlo, modificarlo y compartir copias o versiones modificadas, únicamente para fines no comerciales y conforme a los términos de esa licencia. No se permite comercializar el software ni utilizarlo con fines comerciales. Toda copia o versión que compartas debe incluir el texto de la licencia o su URL y conservar el aviso de copyright indicado en `LICENSE`.

Esta licencia no permite sublicenciar ni transferir los derechos concedidos. Tampoco es una licencia de código abierto aprobada por OSI. Para solicitar permisos de uso comercial, se requiere una autorización o licencia separada del titular.

La licencia cubre únicamente el código y los materiales sobre los que el titular tiene derechos. No concede derechos sobre marcas, publicaciones, contenido, dependencias ni otros materiales de terceros, que pueden estar sujetos a sus propias condiciones.
