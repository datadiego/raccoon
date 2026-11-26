raccoon es una herramienta de reconocimiento para ciberseguridad que integra varias herramientas en una interfaz web, te permite lanzarlas en serie mediante modulos que puedes activar y personalizar, y luego te presenta los datos para navegarlos con facilidad.

## tarea 1

tendremos una pestaña de "scan" que nos llevara al menu donde lanzamos los escaneos, otra de "resultados" pero antes de eso, necesitamos otra de "resolvers" donde vamos a validar una lista de servidores dns que luego usaremos en nuestros escaneos.

La pestaña de resolvers necesita un input al que le pasamos una url con una lista, luego, resuelve los servidores mediante este comando:

resolvalid -u https://example.com/dns_list.txt -o valid_servers.txt -to 5s

para la app usaremos bun, la api mediante hono, la base de datos sqlite, usa SOLO bun, no uses node en ningun momento si bun ya trae esa funcionalidad, el front ahora mismo hazlo extremadamente simple y minimalista con html.

Los servidores dns validos deben almacenarse en sqlite.

## Reglas del proyecto (respetar la estructura actual)

### Stack
- Usar SOLO Bun: `bun:sqlite`, `Bun.spawn`, `Bun.file`, `Bun.env`, etc. Nunca Node ni
  módulos `node:*` si Bun ya ofrece la funcionalidad.
- API con Hono. Base de datos SQLite. Frontend HTML minimalista con CSS y JS vanilla
  incluidos; sin frameworks ni dependencias de frontend.
- Textos de interfaz y mensajes de error en español.
- Estilo visual inspirado en `~/Documentos/nmap-atlas`: paleta Gruvbox, Inter/DM Mono,
  cabecera con marca, tabs subrayadas y paneles con borde suave.

### Estructura (MVC)
- `db/schema.sql`: única fuente de verdad de las tablas. Todo cambio de esquema se hace
  aquí; no crear tablas desde el código.
- `db/init.ts`: ejecuta el schema y crea `data/raccoon.sqlite` solo si la base no existe.
  El servidor lo ejecuta al arrancar (a través de `src/models/db.ts`). También se puede
  lanzar con `bun run db:init`.
- `src/models/`: datos y lógica de dominio. `db.ts` abre la conexión y prepara las
  consultas; los modelos pueden ejecutar herramientas externas (p. ej. `resolvalid`).
- `src/views/`: solo HTML/CSS/JS. Sin SQL, sin acceso a modelos, sin lógica de negocio.
- `src/controllers/`: reciben la petición, llaman a los modelos y devuelven la respuesta.
  Sin SQL embebido ni HTML embebido.
- `src/index.ts`: únicamente el enrutador Hono y el arranque del servidor. Sin lógica.

### Base de datos
- La base vive en `data/raccoon.sqlite` (directorio ignorado por git).
- Los resolvers se guardan con upsert por IP para no duplicarlos.

### Resolvers
- Pestañas: `resolvers`, `scan`, `resultados` (las dos últimas son placeholders).
- URL por defecto: `https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt`.
- Las URLs de GitHub `/blob/` se convierten a `raw.githubusercontent.com` antes de usarlas.
- Validar con `resolvalid -u <url> -o <archivo temporal> -to 5s`; aceptar IPv4 e IPv6;
  borrar el archivo temporal siempre.
- La lista de servidores válidos muestra solo la IP; el botón de vaciar va encima de la lista.

### Scan
- Los módulos se activan con checkbox; el input del target y el botón de Scan van arriba.
- `src/models/scan.ts` prepara los resolvers desde SQLite, ejecuta `shuffledns` con
  `Bun.spawn` (sin shell) y guarda la salida en `data/scan-output.txt`.
- `wordlist.txt` en la raíz es la wordlist por defecto; se puede editar.
- Cada escaneo se guarda en la tabla `scans` (target, módulo, tipo de resultado del módulo
  en `module_type` y fecha).
- `src/models/scan.ts` define `scanModules` con el tipo de resultado de cada módulo:
  `shuffledns` → `subdomain`, `analyticsrelationships` → `domain`, `cero` → `domain`.
- `cero` extrae dominios de certificados TLS con `cero -d <target>`; la opción `-d` ya
  descarta wildcards, IPs y dominios inválidos.
- Los hallazgos van en `scan_results`, clasificados en `domain` o `subdomain` según su
  relación con el target (`src/models/classify.ts`).
- `/resultados` lista los escaneos con target y hora; al hacer clic se despliegan los
  resultados mediante `<details>`, en contenedores separados con título por tipo.
- Los módulos se agrupan en dos secciones en `/scan` (Subdominios y Dominios), cada una con
  un botón **Seleccionar todos** junto a su título; el botón global se llama **Escaneo completo**.
- Los botones de selección son switches: si ya están todos marcados, otra pulsación los
  desmarca; el estado se refleja con la clase `active` y se sincroniza con los checkboxes.
- `analyticsrelationships` usa `--url https://<target> --chain-mode` y filtra avisos/ANSI.
- Los binarios se instalan desde `install/fedora.sh` con Go (`resolvalid`, `shuffledns`,
  `analyticsrelationships`, `cero`) y make (`massdns`).

