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
  cabecera con el logo `logo-minimal.png`, tabs subrayadas y paneles con borde suave. En móvil
  (≤720 px) las tabs se ocultan y `#menu-toggle` despliega `#tabs` con los enlaces y **Salir**;
  el header mide 64 px y el logo de 100 px sobresale 36 px por debajo (`margin-bottom`), con el
  contenido separado para que no se solape.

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
- `src/index.ts`: enrutador Hono, middleware de autenticación y arranque del servidor. Sin lógica
  de negocio.
- `src/models/auth.ts`: verificación de contraseñas, sesiones y cookies.

### Base de datos
- La base vive en `data/raccoon.sqlite` (directorio ignorado por git).
- Los resolvers se guardan con upsert por IP para no duplicarlos. Cada validación reemplaza los
  válidos de su `source_url` y guarda en `resolver_sources` el total de IPs de esa lista; así el
  recuento `válidos/total` no se infla al revalidar.
- `users` guarda usuarios con `password_hash` Argon2id; `sessions` guarda token, `user_id`,
  `created_at` y `expires_at`. `db/init.ts` crea el usuario `raccoon` / `raccoon` si falta,
  hasheando la contraseña con `Bun.password.hash` (nunca texto plano).

### Autenticación
- Sin sesión no se sirve nada: el middleware global de `src/index.ts` redirige cualquier HTML a
  `/login` y responde `401` a cualquier `/api/`; `GET /success.mp3` también queda protegido.
  Solo `GET /login`, `GET /logo.png`, `GET /logo-minimal.png` y `POST /api/login` son públicos;
  `/login` con sesión válida redirige a `/resolvers`.
- `POST /api/login` valida con `Bun.password.verify`, crea un token aleatorio en `sessions` y
  devuelve la cookie `raccoon_session` (HttpOnly, SameSite=Lax, Max-Age de 7 días). Las sesiones
  caducadas se descartan al crear una nueva.
- `GET /logout` elimina la sesión, envía la cookie con `Max-Age=0` y redirige a `/login`. En el
  header **Salir** es un `<a>` con el mismo estilo que las pestañas (no un botón ni una llamada
  `fetch`): uno en `.header-actions` para escritorio y otro `.logout-mobile` dentro de `#tabs` para
  el desplegable. Al pulsar cualquier enlace de `#tabs` se cierra el menú móvil.
- `loginPage()` en `src/views/pages.ts` es una pantalla independiente (sin tabs) con el mismo
  estilo Gruvbox; su formulario envía JSON y muestra errores en español con `textContent`.
- La pestaña `/configuracion` añade la sección **Contraseña**: pide la actual, la nueva y su
  confirmación. `POST /api/password` (`auth.changePassword`) recupera el usuario de la sesión,
  verifica la contraseña actual con `Bun.password.verify`, guarda el nuevo hash con
  `updateUserPassword()` en `db.ts` y mantiene la sesión actual abierta. El front muestra el
  resultado con `textContent` y limpia el formulario cuando tiene éxito.

### Resolvers
- Pestañas: `resolvers`, `scan`, `resultados` (las dos últimas son placeholders).
- URL por defecto: `https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt`.
- Las URLs de GitHub `/blob/` se convierten a `raw.githubusercontent.com` antes de usarlas.
- Validar con `resolvalid -u <url> -o <archivo temporal> -to 5s`; aceptar IPv4 e IPv6;
  borrar el archivo temporal siempre.
- La cabecera **Servidores válidos** muestra `válidos/total` (por ejemplo, `149/250`) leyendo
  `stats` de `GET /api/resolvers`; si el total es desconocido solo muestra los válidos. La lista
  completa muestra solo la IP, va dentro de un `<details>` cerrado por defecto y el botón de vaciar
  queda encima. `countSourceAddresses()` cuenta las IPs de la lista de origen para el denominador.
- `getResolverStats()` devuelve también `lastValidated` (ISO UTC) y `stale`. La antigüedad se
  calcula con `MAX(validated_at)` de `resolver_sources` y `resolvers`, interpretando el
  `CURRENT_TIMESTAMP` de SQLite como UTC; `stale` es `true` pasadas 24 h. `resolverWarning()` pinta
  el aviso rojo discreto en `/resolvers` y `/scan` (con enlace a `/resolvers` en Scan). En
  `/resolvers`, el script oculta el aviso al revalidar la lista.

### Scan
- Los módulos se activan con checkbox; el textarea del target y el botón de Scan van arriba. El
  campo admite un objetivo por línea y el front avisa de que cada uno se lanza como un informe
  independiente; al enviar varios va directo a `/resultados` para verlos todos. El textarea
  mantiene 38 px con una línea, crece hasta 110 px (cinco líneas) y a partir de ahí muestra scroll;
  el alto se recalcula al escribir, al cargar un lanzamiento y al cambiar el ancho de la ventana.
- `src/models/scan.ts` prepara los resolvers desde SQLite, ejecuta `shuffledns` con
  `Bun.spawn` (sin shell) y guarda la salida en `data/scan-output.txt`.
- `execute()` incluye stdout y stderr en los errores (unidos con ` · ` y limpiando ANSI) y acepta
  un `env` opcional fusionado con `Bun.env` y un `cwd` opcional para scripts que deben ejecutarse
  desde su propio directorio, como `reconftw.sh`. Al resumir el error prefiere las líneas que empiezan
  por `[X]`/`[!]`; así se ve `[X] Information not available!` en lugar de la cabecera ASCII de
  `ctfr` y sus avisos. Elegir solo `stderr` ocultaba ese mensaje, que va en stdout.
- `ctfr` se ejecuta con `PYTHONWARNINGS=ignore` para silenciar los `SyntaxWarning` y
  `DeprecationWarning` de Python 3.14. Cuando crt.sh responde que no hay información
  (`Information not available!`, típico 429/502), `runCtfr` reintenta 2 veces más con esperas de
  2 y 4 s; si el fallo es de otro tipo, se propaga enseguida.
- `wordlist.txt` en la raíz es la wordlist por defecto; se puede editar.
- Cada escaneo se guarda en la tabla `scans` (target, módulo, tipo de resultado del módulo
  en `module_type` y fecha).
- `src/models/scan.ts` define `scanModules` con el tipo de resultado de cada módulo:
  `shuffledns` → `subdomain`, `subfinder` → `subdomain`, `assetfinder` → `subdomain`,
  `Sublist3r` → `subdomain`, `reversewhois` → `reversewhois`, `ripe` → `ripe`,
  `alterx` → `subdomain`, `crtsh` → `subdomain`,
  `ctfr` → `subdomain`, `analyticsrelationships` → `domain`, `cero` → `domain`,
  `dig` → `domain`, `whois` → `domain` (y además el registro como `whois`), `katana` → `domain`
  (y además URLs del crawl), `gau` → `url`, `reconftw`, `reconftw_passive`, `reconftw_web` y
  `reconftw_full` → `subdomain` (y además URLs), `nmap` → `nmap`, `burningbase` → `firebase` y
  `gowitness` → `screenshot` (`saveScan` clasifica
  cada hallazgo salvo los tipos fijos, que incluyen `nmap`, `firebase`, `ip`, `asn`, `iprange` y
  `whois`).
- Un módulo puede devolver `string[]` o `{ results, extra }` (`ModuleOutput`). `runner.ts` guarda
  `results` con el `resultType` del módulo y cada entrada de `extra` con su propio tipo dentro de la
  misma fila de `scans`; así `whois` conserva los dominios y añade el registro en `scan_results`
  sin duplicar la ejecución del binario.
- `moduleTarget(module, target)` en `scan.ts` adapta el objetivo al formato de cada herramienta
  antes de llamar a `definition.run()`; el informe siempre conserva el target original. Por
  defecto los módulos reciben el hostname (`targetHost()`), `katana` y `analyticsrelationships`
  la URL completa (`targetUrl()`) y `burningbase`, `gowitness` y `alterx` el target sin tocar
  (sus funciones ya distinguen dominio, URL o CIDR). `targetHost()` conserva la máscara de un
  CIDR para no romper nmap y quita el path solo a hosts y URLs. `classifyResult()` normaliza
  igualmente el target a hostname para que los hallazgos de un escaneo con URL se sigan
  clasificando como dominio/subdominio.
- `cero` extrae dominios de certificados TLS con `cero -d <target>`; la opción `-d` ya
  descarta wildcards, IPs y dominios inválidos.
- `katana` ejecuta `katana -silent -jc -o <temporal> -kf robotstxt -kf sitemapxml` con el
  target por stdin, y pasa el archivo resultante por stdin a `unfurl --unique domains`;
  sin shell. Katana no acepta `-kf robotstxt,sitemapxml` en una sola bandera.
- El mismo archivo del crawl se reutiliza para extraer las URLs: se limpian códigos ANSI,
  se filtran solo `http://`/`https://` válidas con `new URL` y se deduplican por URL exacta,
  conservando mayúsculas, query y fragmentos. Los dominios siguen en `data/katana-output.txt`
  y las URLs en `data/katana-urls-output.txt`. `runKatana` devuelve dominios y URLs juntos;
  `saveScan` los clasifica solos.
- `gau` ejecuta `gau --threads 5 <target> --o <temporal>` con `Bun.spawn` sin shell (el target
  va como argumento posicional, no por stdin). `runGau` lee el archivo temporal, limpia ANSI,
  conserva solo `http(s)` válidas validadas con `new URL`, deduplica por URL exacta y guarda el
  resultado en `data/gau-output.txt`. Recupera URLs históricas de AlienVault OTX, Wayback
  Machine, Common Crawl y URLScan.
- ReconFTW se divide en cuatro módulos que comparten `runReconFtw(target, mode)` y ejecutan sin
  shell desde `cwd` en `~/reconftw` (ruta en `reconFtwScriptPath()`): `reconftw` (`-s`,
  subdominios + web probing, marcado por defecto), `reconftw_passive` (`-p`, OSINT y enumeración
  pasiva), `reconftw_web` (`-w`, web probing y análisis web) y `reconftw_full` (`-r`, recon
  completo). Antes solo existía `-r`: hace OSINT, nuclei y fuzzing antes de escribir
  `subdomains.txt`, tarda horas y al interrumpirse no se guardaba nada. Los modos Pasivo, Web y
  Completo no vienen marcados por defecto para no repetir trabajo. Los cuatro se consideran
  instalados si existe `~/reconftw/reconftw.sh`, no si hay un binario en el `PATH`.
  Tras la ejecución lee `~/reconftw/Recon/<target>/subdomains/subdomains.txt`, los intermedios
  `.tmp/subdomains_tmp.txt`, `.tmp/passive_subs.txt`, `.tmp/subfinder_psub.txt` y
  `.tmp/crtsh_subs.txt`, y las líneas de stdout con hosts del objetivo; para URLs usa
  `webs/webs_all.txt` y `webs/url_extract.txt`. Normaliza y deduplica subdominios, valida URLs
  `http(s)` con `new URL` y las conserva tal cual (query y fragmentos incluidos). Todo se guarda
  en `data/reconftw-output.txt`. Si el proceso termina con error pero hay hallazgos, se entregan
  igual; si no los hay, se lanza el error para que `runner.ts` lo muestre en el informe. El tooltip
  y el README incluyen el aviso exacto del modo activo.
- `gowitness` se ejecuta siempre el último (`lastModules` en backend y `executionOrder()` en el
  frontend), en el bloque **Extras → Screenshots**, separado del resto de módulos. `runGowitness(target, groupId)` recibe el `groupId` desde `runner.ts` y construye los
  hosts con `getHostsByGroup()` (tipos `domain` y `subdomain` del lanzamiento) más el objetivo;
  conserva las URLs completas (path y query) y normaliza wildcards en los hosts, deduplicando
  ambos. Escribe las URLs en un archivo temporal y lanza
  `gowitness scan file -f <archivo> --no-http --port 0 --screenshot-fullpage --screenshot-format png
  --screenshot-path data/screenshots --write-jsonl --write-jsonl-file <jsonl> --threads 6
  --timeout 20 --delay 1 --log-scan-errors` sin shell. `--port 0` evita los puertos 80/443
  predeterminados de gowitness. Parsea el JSONL, descarta `failed` y nombres de archivo inseguros,
  y devuelve `/screenshots/<archivo>\t<url>` como resultados `screenshot` (la URL viene de
  `final_url`/`url` del JSONL); `saveOutput()` guarda solo las rutas en
  `data/gowitness-output.txt`. `assets.serveScreenshot()` sirve esas imágenes con validación del
  nombre, MIME según extensión y la protección de la sesión global; se expone como
  `/screenshots/:name` y como `/s/:id`, donde `id` es el nombre en base64url. El frontend usa siempre
  `/s/:id` para la miniatura y el enlace, de modo que AdGuard no vea `publicidad`/`marketing` en la
  URL de la imagen (bloqueaba la subrecarga pero permitía la navegación directa). En los informes aparecen en
  **Capturas** como miniaturas; cada resultado guarda la ruta y la URL de origen separadas por un
  tabulador, y `buildResultsOutput` pinta la imagen con esa URL como título visible debajo de la
  miniatura (`.screenshot-caption`), además de `title` y `alt`. La galería usa
  `grid-template-columns: repeat(2, minmax(0, 1fr))` (dos por fila). La imagen usa `height: 180 px`,
  `object-fit: cover` y `object-position: top center` (130 px en móvil): las capturas muy altas se
  cortan en lugar de estirar su tarjeta y desajustar la fila. El `src` ya no lleva `?v=<Date.now()>`:
  las imágenes son `loading="lazy"` y se revalidan con `ETag`/`Last-Modified` (304 si no cambiaron).
- `burningbase` es un módulo de **Extras** con `ResultType` propio (`firebase`). Ejecuta
  `burningbase -m full-scan -U https://<target>` con `Bun.spawn` array, sin shell; cada línea del
  campo **Objetivo** llega como un único dominio o URL y se le antepone `https://` si falta. Es activo:
  prueba autenticación anónima y por email y consulta Realtime Database y Firestore; el tooltip
  avisa con `*CUIDADO*`. `parseBurningbaseOutput()` limpia ANSI y extrae las líneas `[OK]`, el
  resumen y las claves de configuración visibles; guarda `data/burningbase-output.txt`. La
  ejecución añade `-o data/burningbase/<uuid>/` y `readFirebaseResources()` recoge los JSON
  exportados como filas `{ kind: "resource", id, path, content }`; los hallazgos van como
  `{ kind: "finding", text }`. La sección **Firebase** (`buildFirebaseOutput()` en el script
  compartido) muestra los hallazgos y un `<details class="firebase-resource">` por JSON con el
  contenido formateado y un enlace `/f/:id` servido por `assets.firebaseResource()`. Va en `extraModules`, antes de
  `lastModules` (`gowitness`), con espejo en `executionOrder()`. `moduleBinaries.burningbase =
  ["burningbase"]` y se instala desde **Configuración → Módulos** con el botón **Instalar**, que
  descarga el binario release Linux x64 en `~/.local/bin/burningbase` sin sudo. Repo:
  https://github.com/datadiego/burningbase.

- `nmap` es un módulo nuevo con `ResultType` propio. `src/models/nmap.ts` concentra los perfiles
  exactos de nmap-atlas (`quick` = `-F --open`, `hosts` = `-sn -n --max-retries=1`,
  `deep` = `-sn -PR -PE -PP -PM -PS80,443,5223 -PA80,443 -PU5353,1900 -n --max-retries=2`,
  `service` = `-sV -sC --open`, `full` = `-sV -sC -O -p-`, `custom` = []), defaults
  (`service`, `-T4`, sin puertos), allowlist de banderas, `parseNmapOptions()`,
  `buildNmapArgs()`, `nmapCommandLine()` y un parser propio de XML sin dependencias nuevas.
  `parseTarget()` acepta hosts, IP, CIDR, rangos y URLs `http(s)` completas (path/query/fragment,
  normalizadas con `new URL()`); `parseTargets()` separa por saltos de línea y valida cada objetivo
  antes de lanzar los informes.
  `runNmap()` construye
  `nmap <flags> -oX - -oN <tmp>/nmap.nmap <target>`, usa `Bun.spawn` con array y `PATH` ampliado,
  aplica el timeout general matando el proceso y el de host como `--host-timeout`, y devuelve JSONL
  (`summary`, `host`, `raw`) que también guarda en `data/nmap-output.txt`. Si el XML está cortado,
  `parseNmapXml()` avisa y muestra los hosts terminados; si no hay `<nmaprun>`, el módulo falla con
  stderr. Se registra antes de `gowitness` (`nmapModules` en `orderModules()` y espejo en
  `executionOrder()`) y usa `moduleBinaries = ["nmap"]`, instalable manualmente con apt/pacman/dnf.
  `/api/scan` acepta `options.nmap`, validado en el controlador. En la tarjeta de nmap los campos de
  zombie y relay aparecen solo al marcar `-sI`/`-b`, los scripts NSE son checkboxes con filtro, el
  campo **Comando** se genera en tiempo real y `gowitness` se gestiona solo desde su módulo de
  **Extras**. No se portan `@xyflow/react`, `@dagrejs/dagre`, `grid`, `hierarchy`, `MiniMap` ni los
  modelos de nodos/aristas: la vista **Informe** es escrita y no muestra ni el resumen del escaneo
  ni el raw (ambos siguen solo en **Raw**). `nmapResultSections()` devuelve únicamente la sección
  **Puertos** (tabla por host con un `details.nmap-port-row` por puerto cerrado por defecto que
  revela servicio, producto, versión, motivo y scripts NSE, más los recuentos agregados
  `extraPorts`), pintada por `buildNmapPorts()` en el `<script>` global de `layout()`. La ficha de
  host con direcciones, nombres, estado, SO y traceroute se retiró del informe; esa información
  sigue en **Raw**. `formatResults()` incluye el `-oN` en Raw; la línea de recuentos sigue siendo
  solo `N dominios · M subdominios`.
- `subfinder` ejecuta `subfinder -d <target> -silent` sin shell, recoge los subdominios de fuentes
  pasivas, los deduplica y guarda `data/subfinder-output.txt`. Declara
  `resultType: "subdomain"`, checkbox en Subdominios y tooltip `rápido`.
- `assetfinder` ejecuta `assetfinder --subs-only <target>` sin shell, deduplica y guarda
  `data/assetfinder-output.txt`. `Sublist3r` ejecuta `sublist3r -d <target> -n` (sin `-b`, para no
  activar subbrute), limpia ANSI y mensajes con `hostnamesFromOutput()`, descarta el objetivo
  exacto, deduplica y guarda `data/sublist3r-output.txt`. Ambos declaran
  `resultType: "subdomain"`; tooltips `rápido` y `lento` respectivamente.
- `reversewhois` y `ripe` son módulos sin binarios ni red: comparten `queryName()`, que quita `www`,
  subdominios y TLD (con sufijos compuestos habituales como `com.es` o `co.uk`) para obtener el
  nombre principal. `runReverseWhois()` construye `https://viewdns.info/reversewhois/?q=<nombre>`
  con `encodeURIComponent` y lo guarda en `data/reversewhois-output.txt`. `runRipe()` construye
  `https://apps.db.ripe.net/db-web-ui/query?bflag=false&dflag=false&rflag=true&searchtext=<nombre>&source=RIPE`
  y lo guarda en `data/ripe-output.txt`. Cada uno devuelve su URL como único hallazgo, declara un
  `resultType` propio (`reversewhois` / `ripe`), checkbox en DNS + IP, icono `whois` y tooltip
  `rápido`. `saveScan()` guarda esos tipos directamente (no los clasifica como URL) y
  `groupedResults()` reubica enlaces antiguos guardados como `url`. En los informes tienen secciones
  propias, **Reverse Whois** y **RIPE**: `buildResultsOutput()` (definida en el script compartido de
  `layout()`) crea `<a target="_blank" rel="noopener noreferrer">` con el texto `ViewDNS` o
  `ripe.net` según el tipo, validando antes el protocolo con `new URL`; las demás URLs muestran su
  texto completo y los dominios/subdominios siguen siendo texto.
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
- En `/scan`, los módulos de **DNS + IP** (`dig`, `whois`, `IP`, `Reverse WHOIS`, `RIPE`, `ASN` y
  `Rangos RADB`, `Rangos WHOIS`) se ejecutan primero, en ese orden, antes del resto del reconocimiento
  horizontal.
  `alterx` se reordena al final del horizontal aunque esté marcado antes que otros, para que parta
  de todos los subdominios disponibles, y `nmap` va después de todo el horizontal, antes de las
  capturas. El frontend (`executionOrder()`) y el backend (`orderModules()` en
  `src/models/scan.ts`, aplicada en `controllers/scan.ts` antes de `startScan`) usan la misma
  preferencia (`dnsIpModules`) para que el esquema y la cola real coincidan incluso si se envían
  módulos desordenados a `/api/scan`.
- `/scan` muestra un panel **Orden de ejecución** con nodos inspirados en el
  `EntityNodeView.tsx`/`styles.css` de nmap-atlas (sin React Flow): superficie con gradiente,
  borde `${surface-3}`, radio 11 px, icono cuadrado de 32 px con badge DM Mono y estados
  `active`/`done`. En lugar de iniciales, `makeFlowIcon()` crea un SVG de 18 px con
  `createElementNS` a partir de `flowIconShapes`: árbol de nodos para subdominios, globo para
  dominios, araña para crawlers (`katana` y `gau` usan `kind: "crawler"` y el color `--blue`) y
  escudo para los cuatro módulos `reconftw*` (`kind: "suite"`, amarillo). `executionOrder()` deriva la cola de los
  checkboxes, pone primero los módulos de DNS + IP, mueve `alterx` al final del horizontal y deja
  `gowitness` al final de todo; el envío usa esa misma función para no duplicar la lógica. `renderFlow()` construye los nodos
  y las flechas con `createElement`/`textContent`, numera cada paso y marca el módulo actual con
  el conector animado. `flowColumns()` elige 4/3/2/1 columnas según `flow.clientWidth`; todas
  las filas van de izquierda a derecha (`.flow-row`, sin `row-reverse`) con flechas `--right`.
  Entre filas se inserta `.flow-turn`, un enlace de retorno con cinco segmentos de 1 px:
  `flow-turn-out` sale del conector derecho del último nodo, `flow-turn-right` baja,
  `flow-turn-across` cruza por el hueco hacia la izquierda, `flow-turn-left` baja hasta el
  punto medio de la fila siguiente y `flow-turn-in` entra por el conector izquierdo del primer
  nodo con su punta de flecha. Mide 100 px con `margin-top`/`margin-bottom` de -38 px, así que
  ocupa solo los 24 px del hueco pero une los puntos medios de ambas filas; los tramos laterales
  van 9 px fuera del borde, dentro del padding del panel. Con una sola columna se usa
  `.flow-turn--straight` con una flecha `--down` de 1 px de ancho (si hereda el `flex-basis` de
  24 px de las horizontales se ve como un bloque gris). El ancho de celda se calcula con
  `--flow-cell` para que encaje sin scroll horizontal. `flowState` conserva `current`/`scans` y un
  listener de `resize` con debounce reconstruye el esquema al cambiar de ancho. Los colores por
  tipo son `--pink` (subdominios) y `--teal` (dominios).
- Los hallazgos van en `scan_results`, clasificados en `domain`, `subdomain` o `url` según su
  relación con el target (`src/models/classify.ts`). `classifyResult` detecta primero las URLs
  `http(s)` y devuelve `url` sin bajarlas a minúsculas; `saveScan` solo normaliza a minúsculas
  dominios/subdominios para no romper rutas ni parámetros sensibles a mayúsculas.
- `/resultados` lista un único informe por lanzamiento con target y hora y muestra
  `Tiempo total`, la línea de recuentos (`N dominios · M subdominios`, sin rótulo), un resumen
  compacto por módulo (`module_summary`: chips con estado y recuentos por tipo, por ejemplo
  `subfinder 12 subdominios`, `nmap 3 registros`, errores o módulos sin resultados) y bloques
  **Dominios** / **Subdominios** / **URLs (N)** con los valores únicos de todos los
  módulos dentro del detalle. La línea de recuentos no cambia; el número de URLs aparece en el título del bloque.
  Al hacer clic en un informe terminado se abre su vista detalle en `/resultados/<id>`.
- `scans.duration_ms` guarda lo que tardó cada módulo: `scan.ts` mide con `performance.now()`
  alrededor de `definition.run()` y `saveScan(..., durationMs)` lo persiste. `getScanGroups()`
  suma los `duration_ms` del grupo. La columna se añade con migración y los informes antiguos
  quedan a 0; el front (`formatDuration`) muestra `desconocido` en ese caso, ms/s o min/s
  según el valor.
- `controllers/scan.ts` usa `parseTargets()`: el campo **Objetivo** admite varios objetivos
  separados por líneas y cada uno se lanza con `startScan()` como un `groupId` independiente, los
  mismos módulos y sus propias opciones (nmap se valida para cada target). La respuesta incluye
  `groups` con todos los lanzamientos y conserva `groupId`/`target` del primero por
  compatibilidad. En el front, un envío con varios objetivos muestra cuántos se han iniciado y
  navega a `/resultados?scan=<primer grupo>`; la lista ya refresca el estado de todos. Los
  objetivos repetidos se deduplican conservando el orden.
- `saveScan` guarda el `groupId` en `scans.scan_group_id` y `getScanGroups()` agrupa las filas por
  ese id. Los escaneos anteriores a la columna reciben `legacy-<id>` y siguen siendo
  informes independientes.
- La ejecución pasa a `src/models/runner.ts`: `startScan` crea la fila en `scan_runs` (estado
  `running`) y lanza los módulos en una promesa no esperada. `markRunModule` actualiza el módulo
  actual y `completeRun` escribe `done`/`error` con el mensaje y la duración. `scans.duration_ms`
  sigue guardando el tiempo por módulo; el informe usa `scan_runs.duration_ms`.
- Si un módulo falla, `runner.ts` captura su error dentro del `for`, guarda una fila en `scans`
  con `error` y resultados vacíos (`saveScan(..., error)`) y continúa con el siguiente módulo;
  `scan_runs.error` reúne `modulo: mensaje` separados por saltos de línea y el estado final es
  `error` si hubo algún fallo. `db/schema.sql` añadió `scans.error` con migración para bases
  antiguas. `getScanGroups()` agrega esos errores al informe y marca el badge **Error**, sin
  perder los hallazgos de los módulos que sí terminaron.
- El error se muestra en tres sitios: sección **Errores** del Informe y del listado de
  `/resultados`, badge **Error** y texto añadido en el bloque Raw de ese módulo, y badge **Error**
  en el nodo correspondiente del esquema de `/scan` (`.flow-node.error`). En `/scan` el texto de
  cada módulo fallado incluye `Error: ...` y ya no se repite el global salvo errores fuera de la
  cola.
- `/resultados` y `/resultados/:id` consultan `/api/scans` y `/api/scans/:id` cada 2,5 s
  mientras haya lanzamientos `running`; `/scan?scan=<id>` consulta `/api/scan-runs/:id` cada
  1,5 s (`GET /api/scan-runs/:id` en `controllers/run.ts`). En
  resultados los informes en curso llevan `.result-item.running` y un badge **En curso** con el
  módulo actual; al hacer clic en su `<summary>` se navega a `/scan?scan=<id>` en vez de
  desplegarse. Los informes terminados navegan a `/resultados/<id>`. Esa vista de scan rellena
  el target, marca los checkboxes del lanzamiento,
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
- La vista detalle `/resultados/:id` la renderiza `resultadoPage(id)` en `src/views/pages.ts`;
  `pages.showResultado` le pasa el parámetro de la ruta y lo escapa con `escapeAttr` en `data-id`.
  Los datos vienen de `GET /api/scans/:id` (`results.show` → `getReport`), que devuelve
  `{ report, scans }`.
- `getScanGroups()` rellena `sources`, un `ResultSources` con
  `sources[resultType][valor] = [módulos]`. Se calcula recorriendo las filas de `scans` junto a
  `groupedResults()`: así la procedencia se conserva también en informes antiguos y un mismo
  valor aportado por varios módulos acumula todos. `ScanGroup` viaja por `/api/scans` y
  `/api/scans/:id` con ese campo. En el front, `buildResultsOutput(values, type, sources)` marca
  cada valor (o enlace, captura o bloque Firebase) con `data-source="Fuente: <módulos>"` y la
  clase `.source-item`; las secciones Nmap usan la unión de `sources.nmap` con `nmap` como
  respaldo. El tooltip compartido de `layout()` delega en `[data-source]` y reutiliza
  `.module-tooltip`, que ahora se crea en el script común para que funcione en todas las vistas.
- Rendimiento en LAN: `getScanGroups()` obtiene todos los `scan_results` en una sola consulta
  (`groupedResultsByScan()`) en vez de una por módulo, y `app.use(compress())` comprime HTML/JSON
  (las capturas no se tocan). En el front, `/resultados` reconcilia el DOM con un `Map` de nodos:
  los informes cerrados no se reconstruyen y un informe en curso solo se sustituye si cambia su
  firma JSON. El detalle hace lo mismo con el informe y los bloques Raw. Las capturas usan
  `loading="lazy"`, conservan su nodo entre polls y se sirven con `ETag`/`Last-Modified` y
  `Cache-Control: private, no-cache`, devolviendo 304 cuando no cambiaron.
- El selector `.layout-switch` usa `role="group"`/`aria-pressed` y la clase `.active` (patrón del
  `Toolbar.tsx` de nmap-atlas). `setMode` alterna los paneles **Informe** y **Raw** y usa
  `history.replaceState` para reflejar el modo en la URL: `?view=raw` para Raw, sin parámetro
  para Informe.
- `renderInforme` muestra el informe agregado (tiempo total, recuentos y bloques por tipo,
  ahora también **URLs (N)**, **Reverse Whois**, **RIPE** y **Capturas**); `renderRaw` muestra un
  bloque `.raw-tool` por
  herramienta con `data.scans` ordenado por `id ASC` (orden de ejecución), usa `formatResults`
  (`Dominios:` / `Subdominios:` / `URLs:`) y añade un botón **Copiar** por bloque.
  Las listas largas de URLs tienen `max-height` con scroll. Todos los `pre` (salida de `/scan`,
  bloques del informe y Raw) llevan `max-width: 100%`, `min-width: 0` y
  `overflow-wrap: anywhere` para que una URL muy larga se rompa dentro de su contenedor y no
  ensanche la página. Cada bloque es un `<details>` con
  `<summary>` cerrado por defecto
  y la chevron se dibuja con `::before`. El botón global `#raw-toggle` abre o colapsa todos a la
  vez y cambia su texto/estado con `updateRawToggle()`; `openRawTools` conserva los bloques
  abiertos por `id` cuando la vista se vuelve a renderizar durante el sondeo. El botón **Copiar**
  llama a `preventDefault()` y `stopPropagation()` para no plegar el bloque. Todo se construye
  con `replaceChildren`/`textContent`, sin inyectar HTML. La vista sigue recargando cada 2,5 s
  mientras `report.status === "running"`.
- Los módulos se agrupan en seis secciones en `/scan` (Subdominios, Dominios, DNS + IP con `dig`,
  `whois`, `IP`, `Reverse WHOIS`, `RIPE`, `ASN`, `Rangos RADB` y `Rangos WHOIS`, Crawlers con `katana`
  y `gau`,
  Integral con `reconftw`, `reconftw_passive`, `reconftw_web` y `reconftw_full`, y Screenshots con
  `gowitness`),
  cada una con un botón **Seleccionar todos** junto a su título, salvo **Puertos y servicios**, que
  solo contiene Nmap y por eso no lo lleva; el botón global se llama
  **Escaneo completo**. Las secciones se envuelven en tres
  `<details class="module-category" open>`: **Reconocimiento horizontal** contiene Subdominios,
  Dominios, DNS + IP (`dig`, `whois`, `IP`, `Reverse WHOIS`, `RIPE`, `ASN`, `Rangos RADB` y
  `Rangos WHOIS`),
  Crawlers e Integral; **Reconocimiento vertical** contiene la tarjeta **Puertos y servicios** con
  Nmap y sus opciones; y **Extras**
  contiene Screenshots, que se ejecuta al final de todo. Todos arrancan abiertos y el chevron se dibuja con
  `::before` ocultando el marker nativo. Los checkboxes nacen marcados solo si
  sus binarios están disponibles: `missingBinaries()` es `async`, usa `Bun.which` sobre
  `moduleBinaries` y, si falla, comprueba con `test -x` en `GOBIN`, `GOPATH/bin`, `~/go/bin` y
  `~/.local/bin`; así funciona aunque el servidor arranque sin esos directorios en el `PATH`. Para
  las rutas que empiezan por `~/` (como `~/reconftw/reconftw.sh`) **espera** `Bun.file().exists()`;
  en esta versión de Bun `exists()` devuelve una Promise, así que una comprobación síncrona hacía que
  ReconFTW pareciera instalado. `scanPage()` también es `async`
  y `controllers/pages.ts` la espera; `moduleCheckbox()` usa `await missingBinaries(...)` y genera
  el label con `disabled` y clase `unavailable` cuando falta algo, añadiendo el binario o ruta
  faltante al tooltip. `availableModules()` excluye los deshabilitados
  de `allSelected`, `toggleModules`, `executionOrder` y `setModules`, para que ni el botón global
  ni el envío los incluyan. `syncButtons()` deja los botones de selección activos al cargar; al
  abrir un informe con `?scan=<id>`, `setModules()` ajusta la selección a los módulos disponibles
  de ese lanzamiento.
- Cada `<label class="check">` lleva `data-doc` con una descripción en español tomada de los
  repositorios originales (ProjectDiscovery para shuffledns/alterx/dnsx/katana/httpx, lc/gau
  para gau, sensepost para gowitness, six2dez para reconftw, az7rb para crt.sh, UnaPibaGeek para
  ctfr, Josue87 para analyticsrelationships y glebarez para cero). El tooltip de ReconFTW incluye
  además el aviso
  exacto: `*CUIDADO* con el modo activo de ReconFTW, puede ser detectado como un ataque de
  denegación de servicio.` El script crea un
  tooltip flotante que se
  muestra con `mouseenter`/`focus` y se oculta con `mouseleave`/`blur`; también sigue al ratón
  con `mousemove`. Estilo: `.module-tooltip`, inspirado en el tooltip de nmap-atlas.
- El mismo label lleva `data-speed` con la categoría de velocidad; `showTooltip` construye el
  contenido con `replaceChildren` (description + `.tooltip-speed`) para no inyectar HTML. La
  palabra se pinta con `.tooltip-speed-value[data-speed=...]` y colores de Gruvbox:
  `rápido` → `--speed-fast` (#8ec07c), `normal` → `--speed-normal` (#d3869b),
  `lento` → `--speed-slow` (#fabd2f), `extremadamente lento` → `--speed-very-slow` (#fb4934)
  y `varía dependiendo del sitio` → `--speed-varies` (#83a598).
- Clasificación: `cero`, `analyticsrelationships`, `subfinder`, `assetfinder`, `dig` e `IP`
  rápidos (fuentes pasivas o consultas breves), `shuffledns`, `ctfr`, `ASN`, `Rangos RADB` y
  `Rangos WHOIS` normales (fuerza bruta DNS sobre una wordlist pequeña, consulta a crt.sh, una
  consulta whois por IP y consultas adicionales a RADB y al registro de cada IP), `Sublist3r` lento
  (varios motores con esperas),
  `katana` extremadamente lento (crawling, 12-15 s observados), `gau` varía según cuántas URLs haya
  en cada proveedor, los cuatro `reconftw*` extremadamente lentos (subdominios, pasivo, web o
  completo) y `gowitness` extremadamente lento (capturas full-page de todos los hosts del lanzamiento);
  `alterx + dnsx` varía según los subdominios semilla
  (hasta 5 pasadas iterativas con `alterx` y `dnsx`) y `crt.sh + httpx` varía según cuántos
  hosts haya que probar.
- Los botones de selección son switches: si ya están todos marcados, otra pulsación los
  desmarca; el estado se refleja con la clase `active` y se sincroniza con los checkboxes.
- `analyticsrelationships` usa `--url https://<target> --chain-mode` y filtra avisos/ANSI.
- `dig` ejecuta cuatro consultas `dig +short <target> CNAME|MX|NS|SOA` sin shell. Un helper
  `hostnamesFromOutput()` limpia ANSI, parte por espacios, quita el punto final y los wildcards,
  descarta IPs y deduplica; guarda los nombres en `data/dig-output.txt`.
- `digip` (etiqueta **IP**, en **Reconocimiento horizontal → DNS + IP**) ejecuta `dig +short
  <target>`, valida cada línea como IPv4
  (cuatro octetos entre 0 y 255) o IPv6 (solo hexadecimal y `:`) y deduplica; guarda en
  `data/digip-output.txt`. Declara `resultType: "ip"`, su sección propia es **Direcciones IP** y
  comparte el binario `dig` mediante `moduleBinaries.digip = ["dig"]`; no está en `moduleOrder`
  porque no se instala por separado ni forma parte de `verticalModules`.
- `whois` ejecuta `whois <target>`, filtra las líneas `Name Server`/`Nameserver`/`Nserver`,
  `Registrar WHOIS Server`, `Whois Server` y `ReferralServer`, quita prefijos `whois://`/`rwhois://`
  y puertos, reutiliza el mismo helper y guarda esos dominios en la sección **Dominios**.
  `whoisRecordValues()` recorre el registro y conserva solo los campos conocidos (dominio, registry
  ID, registrador, URL, fechas, estados, IANA, contactos de abuso, DNSSEC, nameservers, campos de
  RIR como `inetnum`/`netname`/`abuse-mailbox`, etc.); descarta avisos legales y comentarios `%`/`#`.
  Devuelve `{ results, extra: { whois: record } }`, así el registro se guarda con el tipo `whois` y
  se muestra en su propia sección **WHOIS**. `data/whois-output.txt` incluye dominios y registro.
  `dig` y `whois` declaran `resultType: "domain"` y sus binarios se comprueban con `Bun.which`.
- `capture()` separa la ejecución de `execute()` y de `whoisOutput()`: whois puede terminar con
  código distinto de 0 tras cerrar la conexión (`fgets: Conexión reinicializada por la máquina
  remota`) aunque stdout ya tenga el registro. `whoisOutput()` acepta esa salida y solo lanza
  error si stdout está vacío; lo usan `whois`, `asn`, `radb` e `ipranges`. Así el informe muestra los
  resultados en lugar de marcar el módulo como fallido por un aviso del cliente.
- `asn` (etiqueta **ASN**, en **DNS + IP** dentro del reconocimiento horizontal) reutiliza
  `resolveIps()` —el helper de `digip`— para obtener las IPs del objetivo, ejecuta
  `whois <ip>` para cada una con `Bun.spawn` y `asnValues()` deja solo los identificadores
  `AS<dígitos>` (sin `origin:` ni otros prefijos), deduplicados. Declara `resultType: "asn"`, su
  sección propia es
  **ASN** y guarda en `data/asn-output.txt`. El script compartido normaliza también los informes
  antiguos con `asnValues()` antes de pintar la sección. Usa `moduleBinaries.asn = ["dig", "whois"]`
  y no está
  en `moduleOrder` porque no se instala por separado. Si no hay IPs devuelve una lista vacía; si
  todas las consultas whois fallan, propaga el primer error.
- Los rangos IPv4 se extraen con dos módulos separados porque usan métodos distintos:
  `radb` (etiqueta **Rangos RADB**) y `ipranges` (etiqueta **Rangos WHOIS**), ambos en **DNS + IP**.
- `radb` resuelve las IPs con `resolveIps()`, toma los ASN del grupo con
  `getResultsByGroupType(groupId, "asn")` si el módulo ASN ya se ejecutó y, si no hay, los extrae
  con `whois <ip>` y `asnValues()` mediante `targetAsns()`. Después lanza
  `whois -h whois.radb.net -- "-i origin AS<ASN>"` por cada ASN, valida y deduplica los CIDR con
  `ipv4Ranges()` y guarda en `data/radb-output.txt`. Declara `resultType: "iprange"` (comparte la
  sección **Rangos IP**) y `moduleBinaries.radb = ["dig", "whois"]`. Reutiliza los ASN del grupo
  como optimización, pero no depende de marcar ASN.
- `ipranges` resuelve las IPs con `resolveIps()`, ejecuta `whois -b <ip>` por cada una, valida y
  deduplica los CIDR con `ipv4Ranges()` y guarda en `data/ipranges-output.txt`. Declara también
  `resultType: "iprange"` y `moduleBinaries.ipranges = ["dig", "whois"]`. Ninguno está en
  `moduleOrder` porque no se instalan por separado. `waitAll()` tolera fallos parciales de whois y
  cada módulo solo propaga un error si ninguna de sus consultas devuelve datos.
- La instalación ya no depende de un script que instala todo: `src/models/installer.ts` define
  recetas por herramienta (`installSteps`) con comandos fijos ejecutados con `Bun.spawn` sin shell.
  `POST /api/install/:module` valida el nombre contra esa whitelist y devuelve un resumen de los
  pasos. Las recetas cubren `resolvalid`, `shuffledns` + `massdns`, `subfinder` (v2, requiere Go
  1.26), `assetfinder`, `Sublist3r` (clon en `~/recon-tools/Sublist3r`, venv en
  `~/recon-tools/sublist3r-venv` y wrapper en `~/go/bin/sublist3r`), `alterx` + `dnsx`,
  `crt.sh` v3 + `httpx`, `ctfr` (venv en `~/recon-tools/ctfr-venv` con wrapper en `~/go/bin/ctfr`),
  `analyticsrelationships` (clon en `~/recon-tools`, nunca dentro del repo), `cero`, `katana` +
  `unfurl`, `gau` v2 y `gowitness`. Los clones auxiliares siguen en `~/recon-tools`.
- Las herramientas que requieren sudo o scripts interactivos (`dig` con `dnsutils`/`bind`/`bind-utils`,
  `whois` y el `install.sh` de ReconFTW) no se lanzan desde la app: `/configuración` muestra los
  comandos para Ubuntu/Debian, Arch y Fedora/RHEL. `shuffledns` es instalable
  desde la app, pero compilar `massdns` necesita `gcc`/`make`; si faltan, el error de
  **Compilar massdns** lo indica. Los mensajes de error priorizan `stderr` sobre `stdout` y descartan
  los `make: Entering/Leaving directory`, que ocultaban el error real del compilador. Los módulos Go
  necesitan Go en el `PATH` (1.26+ por `subfinder`); `goBin` respeta `GOBIN` o `GOPATH/bin` y solo
  usa `~/go/bin` como fallback. La receta añade `/usr/local/go/bin` y ese directorio al `PATH` de la
  instalación, y `execute()` antepone `GOBIN`, `GOPATH/bin`, `~/go/bin` y `~/.local/bin` al `PATH` de
  cada módulo en tiempo de ejecución.
- `dependencyGroups()` devuelve los prerrequisitos para Ubuntu/Debian (`build-essential`,
  `python3-venv`), Arch (`base-devel`, `python`, `python-pip`) y Fedora/RHEL (`gcc make`, `python3`),
  más `git` y `curl`; Go no se incluye porque 1.26+ se instala desde https://go.dev/doc/install.
  `/configuración` los muestra en una sección `<details class="module-category config-section">`
  llamada **Dependencias del sistema**, cerrada por defecto y situada antes de **Módulos**. Cada distro
  es un `.install-item command-item` en su propia fila, con el título arriba y el
  `.install-code.command-code` (`flex: 1 1 100%`) debajo; resetea `top`/`right`/`z-index` del
  `.install-code` de los popups, o el bloque se sale del contenedor. Lleva un botón `.copy-icon` con
  SVG de portapapeles a la derecha, dentro del bloque; Ubuntu usa un único comando con `&&` para no
  repetir líneas. `manualCommandGroups()` hace lo mismo para los módulos manuales (`dig`, `whois`,
  `nmap`, ReconFTW): la fila del módulo lleva un `<details class="module-commands">` con **Ver comandos** y,
  dentro de esa misma tarjeta, `.command-group` por sistema con su título y su bloque copiable; no son
  tarjetas hermanas. Si un módulo tiene ambos, **Instalar** queda en la fila del módulo. El script
  clona el bloque y elimina los `<button>` para copiar solo el texto. `copyText()` usa
  `navigator.clipboard.writeText` y, si falla (por ejemplo al abrir la app por IP en vez de
  `localhost`), un `<textarea>` oculto con `document.execCommand("copy")`; el icono pasa a una marca
  de check y vuelve al portapapeles en 1,2 s. Bun no se menciona: si la app está corriendo, ya está
  instalado.
- `/configuración` renderiza de forma asíncrona un listado con el estado de cada herramienta
  (`missingFor()`, que reutiliza `missingBinaries()` salvo para `resolvalid`) y un botón
  **Instalar** y/o un bloque de comandos con icono de copiar. Las tres secciones (**Dependencias del sistema**,
  **Módulos** y **Contraseña**) son
  `<details class="module-category config-section">` (cerrados por defecto) con el mismo chevron
  que los grupos de `/scan`. Tras instalar **no se recarga la página**: `POST /api/install/:module`
  devuelve `stillMissing`, y el script mantiene visibles el mensaje y la salida; si ya no falta nada,
  cambia el estado a «Instalado» y retira las acciones de ese módulo (útil cuando un binario como
  `massdns` lo comparte `shuffledns`).
- Los scripts `install/fedora.sh` e `install/ubuntu.sh` se conservan como referencia manual, pero
  ni la app ni Docker los ejecutan. `.gitignore` ignora un eventual
  `install/AnalyticsRelationships/` heredado de versiones anteriores.

### Docker
- `Dockerfile` parte de `oven/bun:1.4`, copia `/usr/local/go` desde una etapa `golang:1.26` e
  instala solo dependencias base (`build-essential`, `ca-certificates`, `git`, `make`, Python 3
  con venv). No ejecuta scripts de instalación: las herramientas se instalan desde
  **Configuración → Módulos**. `ENV PATH` incluye `/usr/local/go/bin` y `/root/go/bin`;
  `HOME=/root` para que la app encuentre `~/reconftw`. Copia también `logo-minimal.png`, que el
  header sirve desde `/logo-minimal.png`.
- `docker-compose.yml` expone `${PORT:-3000}:3000`, monta `raccoon-data` en `/app/data`,
  `reconftw-data` en `/root/reconftw/Recon` y `./wordlist.txt` solo de lectura; añade un
  healthcheck contra `/login`.
- `.dockerignore` excluye `.git`, `node_modules`, `data`, SQLite, clones auxiliares y documentación
  para no copiar basura al contexto de build.

