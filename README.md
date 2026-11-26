# Herramientas Informáticas

Un proyecto de Next.js que agrupa herramientas útiles para el día a día en informática, como generadores de contraseñas, ayudantes de regex, atajos de teclado de Windows y más.

## Herramientas disponibles

| Herramienta | Ruta | Descripción |
| --- | --- | --- |
| Generador de contraseñas | `/password-generator` | Genera contraseñas seguras y frases fáciles de recordar con opciones configurables. |
| Asistente de Regex | `/regex-helper` | Construye y prueba expresiones regulares de forma interactiva. |
| Atajos de Windows | `/windows-shortcuts` | Consulta atajos de teclado útiles para Windows. |
| Comandos de Git | `/git-commands` | Muestra comandos de Git frecuentes con su descripción. |
| Listado de IA | `/ia-list` | Reúne enlaces a herramientas de inteligencia artificial. |
| Calculadora de margen | `/price-margin` | Calcula el margen de beneficio a partir de los datos de precio y coste. |
| Generador de códigos QR | `/qr-generator` | Genera códigos QR estáticos personalizados. |
| Gestión de QR dinámicos | `/qr-manager` | Crea QR redireccionables y cambia sus destinos. |

## QR dinámicos con Neon

La aplicación crea automáticamente las tablas de QR y estadísticas en Neon al usar por primera vez la API. Copia `.env.example` a `.env.local` para desarrollo y sustituye los valores de ejemplo. En Vercel, configura esas mismas variables:

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión PostgreSQL de Neon. |
| `QR_ADMIN_PASSWORD` | Contraseña de administrador, de al menos 12 caracteres. |
| `QR_SESSION_SECRET` | Secreto aleatorio de al menos 32 caracteres para firmar las sesiones. |
| `APP_URL` | URL base permanente de producción, por ejemplo `https://tu-dominio.vercel.app`, sin barra final. |

En Neon, crea una base de datos y copia su cadena de conexión. Añade las variables en **Vercel → Project Settings → Environment Variables** y vuelve a desplegar. Para generar secretos seguros localmente, puedes usar `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`; genera valores distintos para la contraseña y el secreto de sesión. No los compartas ni los guardes en el repositorio.

Después del despliegue, abre `/qr-manager` para iniciar sesión, crear códigos, consultar el total de escaneos y ver el resumen diario de los últimos 30 días. Solo se guardan contadores agregados por día; no se almacenan IP ni datos personales. El QR contiene una URL de tu dominio que redirige al destino guardado en Neon; modificar el destino no cambia el QR. Usa siempre el dominio permanente indicado en `APP_URL` antes de imprimirlo.

## Tecnologías Utilizadas

- **Next.js**: Framework de React para renderizado del lado del servidor y generación estática.
- **TypeScript**: Para tipado estático y mejor mantenibilidad del código.
- **Tailwind CSS**: Para estilos rápidos y responsivos.
- **React**: Biblioteca principal para la construcción de la interfaz de usuario.

## Estructura del proyecto

```text
src/
   app/
      (tools)/
         git-commands/
         ia-list/
         password-generator/
         price-margin/
         regex-helper/
         windows-shortcuts/
      layout.tsx
      page.tsx
   components/
   hooks/
   utils/
```

## Cómo Configurar el Proyecto

1. Clona el repositorio:

   ```bash
   git clone https://github.com/tu-usuario/herramientas-informaticas.git
   cd herramientas-informaticas
Instala las dependencias:

bash
Copy
npm install
Ejecuta el servidor de desarrollo:

bash
Copy
npm run dev
Abre tu navegador en http://localhost:3000 para ver el proyecto en acción.

## Ejecutar con Docker

Con Docker Desktop iniciado, ejecuta:

```bash
docker compose up --build
```

La aplicación estará disponible en http://localhost:3000. Los cambios en el código se reflejan automáticamente. Para detenerla, usa `Ctrl+C`; para eliminar el contenedor y el volumen de dependencias, ejecuta `docker compose down -v`.

