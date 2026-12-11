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

Este proyecto se distribuye bajo la **licencia MIT** (consulta el archivo `LICENSE`). Puedes utilizarlo, copiarlo, modificarlo y distribuir versiones propias, incluso con fines comerciales, siempre que conserves el aviso de copyright y el texto de la licencia. La licencia no cubre automáticamente contenido, marcas, publicaciones, dependencias ni materiales de terceros que mantengan sus propios derechos.
