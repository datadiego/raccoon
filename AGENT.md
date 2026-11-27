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
  `shuffledns` → `subdomain`, `alterx` → `subdomain`, `crtsh` → `subdomain`,
  `ctfr` → `subdomain`, `analyticsrelationships` → `domain`, `cero` → `domain`,
  `katana` → `domain`.
- `cero` extrae dominios de certificados TLS con `cero -d <target>`; la opción `-d` ya
  descarta wildcards, IPs y dominios inválidos.
- `katana` ejecuta `katana -silent -jc -o <temporal> -kf robotstxt -kf sitemapxml` con el
  target por stdin, y pasa el archivo resultante por stdin a `unfurl --unique domains`;
  sin shell. Katana no acepta `-kf robotstxt,sitemapxml` en una sola bandera.
- `alterx` usa los subdominios guardados para el target (`getSubdomains` en `db.ts`) como
  semilla y encadena `alterx | dnsx` por stdin; sin shell. Si no hay semillas, avisa de que
  hay que ejecutar `shuffledns` primero.
- `alterx` es iterativo: cada pasada usa como semilla los hallazgos nuevos de la anterior y
  se detiene cuando no aparece ningún subdominio inédito (tope de 5 pasadas y 1000
  permutaciones por pasa para acotar el tiempo). `dnsx` usa los resolvers validados (`-r`)
  cuando hay alguno en la base.
- `crtsh` encadena `crt.sh -d <target> -q | httpx -silent` por stdin, sin shell. La versión
  instalada es la v3 en Go (`go install github.com/az7rb/crt.sh/v3@latest`), cuyo binario se
  llama `crt.sh`; `-q` da salida limpia para poder tuberla. `httpx` devuelve URLs y el módulo
  extrae el hostname con `new URL`, deduplica y filtra con la misma expresión de los demás
  módulos. Guarda la salida en `data/crtsh-output.txt`.
- `ctfr` ejecuta `ctfr -d <target>` (script Python de `UnaPibaGeek/ctfr` instalado como
  ejecutable en `~/go/bin/ctfr`). El script imprime una cabecera ASCII y líneas
  `[-] <subdominio>`; el módulo filtra esas líneas, quita el prefijo `*.`, deduplica y guarda
  en `data/ctfr-output.txt`. Consulta solo crt.sh, sin wordlist ni fuerza bruta.
- En `/scan`, el módulo `alterx` se reordena al final de la cola aunque esté marcado antes
  que otros, para que parta de todos los subdominios disponibles.
- Los hallazgos van en `scan_results`, clasificados en `domain` o `subdomain` según su
  relación con el target (`src/models/classify.ts`).
- `/resultados` lista un único informe por lanzamiento con target y hora; al desplegar
  muestra `Tiempo total`, la línea de recuentos (`N dominios · M subdominios`, sin rótulo) y
  bloques **Dominios** / **Subdominios** con los valores únicos de todos los módulos.
- `scans.duration_ms` guarda lo que tardó cada módulo: `scan.ts` mide con `performance.now()`
  alrededor de `definition.run()` y `saveScan(..., durationMs)` lo persiste. `getScanGroups()`
  suma los `duration_ms` del grupo. La columna se añade con migración y los informes antiguos
  quedan a 0; el front (`formatDuration`) muestra `desconocido` en ese caso, ms/s o min/s
  según el valor.
- El front genera un `groupId` por envío y lo pasa en la única petición a `/api/scan`;
  `saveScan` lo guarda en `scans.scan_group_id` y `getScanGroups()` agrupa las filas por
  ese id. Los escaneos anteriores a la columna reciben `legacy-<id>` y siguen siendo
  informes independientes.
- La ejecución pasa a `src/models/runner.ts`: `startScan` crea la fila en `scan_runs` (estado
  `running`) y lanza los módulos en una promesa no esperada. `markRunModule` actualiza el módulo
  actual y `completeRun` escribe `done`/`error` con el mensaje y la duración. `scans.duration_ms`
  sigue guardando el tiempo por módulo; el informe usa `scan_runs.duration_ms`.
- `/resultados` y `/scan?scan=<id>` consultan `/api/scans` y `/api/scan-runs/:id` cada 1,5 s
  mientras haya lanzamientos `running` (`GET /api/scan-runs/:id` en `controllers/run.ts`). En
  resultados los informes en curso llevan `.result-item.running` y un badge **En curso** con el
  módulo actual; al hacer clic en el `<summary>` se navega a `/scan?scan=<id>` en vez de
  desplegarse. Esa vista de scan rellena el target, marca los checkboxes del lanzamiento,
  resalta el módulo activo con `.check.active` y muestra `Ejecutando...`/`Pendiente` para los
  que aún no tienen fila en `scans`.
- Borrar un informe en curso llama a `cancelRun`; **Borrar todos** a `cancelAllRuns`, para que
  los módulos en marcha no vuelvan a guardar hallazgos huérfanos. `results.remove`/`clear` se
  encargan de esto además de las sentencias `DELETE` de `db.ts`.
- Al terminar, `/scan` reproduce `success.mp3` (audio desbloqueado en el gesto de envío) y va a
  `/resultados?scan=<groupId>` solo si el escaneo se lanzó desde esa página; si se abrió con
  `?scan=`, se queda en `/scan` mostrando el estado final. En resultados, si el
  informe resaltado pasa de `running` a `done`, también suena el aviso.
- `/resultados` lee el parámetro `scan`, abre ese `<details>` y le añade la clase `highlight`
  para dejar el informe recién terminado a la vista. `GET /success.mp3` lo sirve el
  controlador `audio.ts` desde la raíz del proyecto.
- Los módulos se agrupan en dos secciones en `/scan` (Subdominios y Dominios), cada una con
  un botón **Seleccionar todos** junto a su título; el botón global se llama **Escaneo completo**.
- Cada `<label class="check">` lleva `data-doc` con una descripción en español tomada de los
  repositorios originales (ProjectDiscovery para shuffledns/alterx/dnsx/katana/httpx, az7rb
  para crt.sh, UnaPibaGeek para ctfr, Josue87 para analyticsrelationships y glebarez para
  cero). El script crea un
  tooltip flotante que se
  muestra con `mouseenter`/`focus` y se oculta con `mouseleave`/`blur`; también sigue al ratón
  con `mousemove`. Estilo: `.module-tooltip`, inspirado en el tooltip de nmap-atlas.
- El mismo label lleva `data-speed` con la categoría de velocidad; `showTooltip` construye el
  contenido con `replaceChildren` (description + `.tooltip-speed`) para no inyectar HTML. La
  palabra se pinta con `.tooltip-speed-value[data-speed=...]` y colores de Gruvbox:
  `rápido` → `--speed-fast` (#8ec07c), `normal` → `--speed-normal` (#d3869b),
  `lento` → `--speed-slow` (#fabd2f), `extremadamente lento` → `--speed-very-slow` (#fb4934)
  y `varía dependiendo del sitio` → `--speed-varies` (#83a598).
- Clasificación: `cero` y `analyticsrelationships` rápidos (consultas <1-1 s), `shuffledns` y
  `ctfr` normales (fuerza bruta DNS sobre una wordlist pequeña y consulta a crt.sh),
  `katana` extremadamente lento
  (crawling, 12-15 s observados); `alterx + dnsx` varía según los subdominios semilla
  (hasta 5 pasadas iterativas con `alterx` y `dnsx`) y `crt.sh + httpx` varía según cuántos
  hosts haya que probar. La categoría `lento` sigue disponible
  en la paleta para futuros módulos; ninguno la usa actualmente.
- Los botones de selección son switches: si ya están todos marcados, otra pulsación los
  desmarca; el estado se refleja con la clase `active` y se sincroniza con los checkboxes.
- `analyticsrelationships` usa `--url https://<target> --chain-mode` y filtra avisos/ANSI.
- Los binarios se instalan desde `install/fedora.sh` con Go (`resolvalid`, `shuffledns`,
  `analyticsrelationships`, `cero`, `katana`, `unfurl`, `alterx`, `dnsx`, `httpx` y
  `crt.sh` v3), Python 3 con `requests` (`ctfr`, instalado como ejecutable) y make
  (`massdns`).

