# Galaxia del Saber

App de repaso gamificada para Primaria, con cuentas por alumna, zona de adultos por familia y panel de administración.

## Estructura

- `public/`: la app (HTML + JS, sin build). `seed.json` tiene los temas iniciales y la plantilla de exámenes.
- `api/`: funciones serverless de Vercel.
  - `auth.js`: entrar, salir y quién soy.
  - `data.js`: progreso, sesiones, temas y exámenes de una alumna.
  - `ai.js`: llamadas a la IA (Claude u OpenAI) con límite diario. La clave solo vive en el servidor.
  - `admin.js`: alumnas, padres, temas, asignaciones, exámenes e importación.
- Base de datos: Postgres (Neon). Las tablas se crean solas en la primera petición.

## Despliegue en Vercel

1. Importar este repositorio en Vercel (framework: Other).
2. En Storage, añadir Neon (Postgres) y conectarlo al proyecto. Crea la variable `DATABASE_URL`.
3. Variables de entorno:
   - `SESSION_SECRET`: texto aleatorio largo (por ejemplo, el resultado de `openssl rand -hex 32`).
   - `ADMIN_USER`: tu usuario de superadmin.
   - `ADMIN_PASSWORD`: contraseña del superadmin para el primer acceso.
   - IA (informe de la zona de adultos, corrección de respuestas abiertas, «Explícamelo»). Una de las dos:
     - `ANTHROPIC_API_KEY`: clave de Claude (preferente). Modelo por defecto `claude-sonnet-5-5`.
     - `OPENAI_API_KEY`: clave de OpenAI. Modelo por defecto `gpt-5-mini`.
   - `AI_MODEL` (opcional): cambiar el modelo.
   - `AI_LIMIT_USER` (opcional, por defecto 10): llamadas a la IA por usuario y día. El superadmin no tiene este límite.
   - `AI_LIMIT_TOTAL` (opcional, por defecto 40): llamadas a la IA en total al día.
4. Redeploy después de añadir las variables.

## Primer uso

1. Entrar con `ADMIN_USER` y `ADMIN_PASSWORD`. La cuenta de superadmin se crea en ese momento.
2. Administración → Alumnas: crear cada alumna con su usuario y contraseña.
3. Importar → «Cargar contenido inicial» para meter los temas en la biblioteca.
4. Importar → «Importar progreso» para pasar el progreso de la app antigua a una alumna.
5. Padres: crear la cuenta del padre o la madre y marcar sus hijas.
6. Exámenes: añadir los exámenes de la plantilla a cada alumna y poner las fechas.

## Roles

- `admin`: todo. Puede entrar en la app de cualquier alumna y en su zona de adultos.
- `parent`: entra directamente en la app de su hija y en su zona de adultos, sin PIN.
- `student`: solo su app. La zona de adultos le pide el PIN que haya puesto la familia.
