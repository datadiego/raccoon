# raccoon

Herramienta de reconocimiento con interfaz web: valida resolvers DNS con
`resolvalid`, lanza escaneos en segundo plano y permite navegar los resultados
tanto como informe agregado como por la salida de cada herramienta.

## Uso

Necesitas Go 1.26 o superior en el `PATH` (lo requiere `subfinder`). No hace falta añadir `~/go/bin`
al `PATH`: la app busca también en `GOBIN`, `GOPATH/bin` y `~/.local/bin`. Entra en la app y usa la pestaña **Configuración**:
la sección plegable **Dependencias del sistema** (cerrada por defecto, encima de **Módulos**) reúne los
requisitos (Go, `gcc`/`make`, `git`, Python 3 con `venv`/`pip` y `curl`) con comandos para Ubuntu/Debian,
Arch y Fedora/RHEL, una distro por fila; cada bloque lleva un icono de copiar a la derecha, dentro
del código. En **Módulos** puedes
instalar cada herramienta por separado con un clic. Los módulos que requieren sudo (`dig`, `whois` y
ReconFTW) muestran **Ver comandos**; al abrirlo aparecen, dentro de la tarjeta del módulo, un bloque
por sistema (Ubuntu/Debian, Arch y Fedora/RHEL) con el mismo estilo que **Dependencias del sistema**:
título, código y botón de copiar. Los scripts de `install/` se conservan como referencia, pero ya no
son el mecanismo de instalación. Si faltan `gcc`/`make` para compilar `massdns`, el error de
**Compilar massdns** lo indica y puedes instalarlos tú antes de reintentar. `shuffledns` solo muestra
el botón **Instalar**.
Tras instalar, la página no se recarga: se mantiene el mensaje y la salida de cada paso y se marca
el módulo como instalado solo si ya no falta ningún binario.

```sh
bun install
bun run dev      # o: bun run start
```

### Docker

El `Dockerfile` parte de `oven/bun:1.4`, copia Go desde la imagen `golang:1.26` e instala solo las
dependencias base (`build-essential`, `git`, `make`, Python 3 con venv). Las herramientas se
instalan desde **Configuración → Módulos** tras entrar. Para levantarla:

```sh
docker compose up -d --build
```

La app queda en http://localhost:3000. El puerto del host se puede cambiar con `PORT=3001 docker
compose up -d`. Los volúmenes `raccoon-data` y `reconftw-data` conservan la base SQLite y la salida
de ReconFTW; `./wordlist.txt` se monta solo de lectura.

Al arrancar se crea el usuario `raccoon` con contraseña `raccoon` si no existe. Las contraseñas
se guardan hasheadas con Argon2id (`Bun.password.hash`) en la tabla `users` y las sesiones en
`sessions` (token aleatorio, HttpOnly, `SameSite=Lax`, 7 días). Sin sesión iniciada no se sirve
nada: cualquier página redirige a `/login` y cualquier ruta `/api/` responde `401`, incluido
`/success.mp3`. El enlace **Salir** del header cierra la sesión. En **Configuración** se puede
cambiar la contraseña indicando la actual, la nueva y repitiéndola.

Abre http://localhost:3000, inicia sesión con `raccoon` / `raccoon` y pulsa **Validar** en
`/resolvers`: el formulario ya trae
por defecto `https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt`.
La lista debe contener direcciones IP, una por línea. Las URLs de GitHub con
`/blob/` se convierten automáticamente a `raw.githubusercontent.com`.

El comando ejecutado es:

```sh
resolvalid -u <url> -o <archivo temporal> -to 5s
```

Los resultados se guardan en la tabla `resolvers` de `data/raccoon.sqlite`.
La cabecera **Servidores válidos** muestra el recuento en formato `válidos/total` (por ejemplo,
`149/250`) y la lista completa queda dentro de **Lista completa**, un desplegable cerrado por
defecto. El total es el número de IPs de las listas validadas; si no se puede contar, solo se
muestra el número de válidos. Si la última validación tiene más de 24 h, `/resolvers` y `/scan`
muestran un aviso rojo discreto con la fecha de esa validación; en `/scan` incluye un enlace para
volver a validar la lista.
El esquema vive en `db/schema.sql` y `db/init.ts` lo aplica al arrancar el servidor y
crea el usuario inicial (también se puede ejecutar con `bun run db:init`).

## Estructura (MVC)

- `db/`: esquema SQL e inicialización de la base.
- `src/models/`: persistencia en SQLite, autenticación y lógica de los módulos de escaneo.
- `src/views/`: HTML y estilos.
- `src/controllers/`: manejo de peticiones y respuestas.
- `src/index.ts`: enrutador con Hono.

## Rutas

- `GET /login`: pantalla de acceso (pública, como `POST /api/login`, `GET /logo.png` y
  `GET /logo-minimal.png`, que sirven los logos del login y del header).
- `POST /api/login` con `{ "username": "raccoon", "password": "raccoon" }`: verifica el hash y
  devuelve la cookie `raccoon_session`.
- `GET /logout`: borra la sesión y la cookie, y redirige a `/login`; es el enlace **Salir** del
  header.
- `POST /api/password` con `{ "currentPassword", "newPassword", "confirmPassword" }`: cambia la
  contraseña del usuario; la sesión actual sigue abierta.
- `POST /api/install/:module`: instala un módulo concreto desde una whitelist de recetas fijas;
  devuelve un resumen de los pasos. Los módulos con sudo no tienen ruta de instalación y muestran
  sus comandos en `/configuración`.
- `GET /resolvers`, `/scan`, `/resultados`, `/resultados/:id`, `/configuracion`: interfaz HTML.
- `POST /api/resolvers/validate` con `{ "url": "..." }`: valida y guarda; devuelve `count`
  (válidos), `total` (IPs de la lista) y `stats`.
- `GET /api/resolvers`: devuelve los resolvers guardados y `stats` con `valid`, `total`,
  `lastValidated` (ISO UTC) y `stale`.
- `DELETE /api/resolvers`: vacía la lista.
- `POST /api/scan` con `{ "target": "target.com\notro.com", "modules": ["nmap"], "options": { "nmap": { ... } } }`:
  crea un informe por cada objetivo separado por líneas y lanza los módulos en segundo plano
  (`shuffledns`, `subfinder`, `assetfinder`, `Sublist3r`, `Reverse WHOIS`, `RIPE`, `alterx`,
  `crtsh`, `ctfr`, `analyticsrelationships`, `cero`, `dig`, `whois`, `Rangos RADB`, `Rangos WHOIS`,
  `katana`, `gau`, `reconftw`, `reconftw_passive`, `reconftw_web`, `reconftw_full`, `nmap`,
  `burningbase` y `gowitness` (siempre el último)); responde enseguida con
  `{ "groups": [{ "groupId", "target", "modules" }], "groupId", "target", "modules" }`, donde
  `groupId`/`target` son los del primer objetivo por compatibilidad. El objeto `options.nmap` es
  opcional y se valida con la misma allowlist del formulario para cada objetivo; las capturas se
  activan marcando el módulo `gowitness`, que ya está en su propia sección **Extras**.
- `GET /api/scan-runs/:id`: estado del lanzamiento (`running`/`done`/`error`, módulo actual) y
  resultados parciales.
- `GET /api/scans`: devuelve los informes guardados, con su estado, resultados, el mapa
  `sources` que indica qué módulos aportaron cada valor y `module_summary` con los recuentos por
  módulo (estado, errores y cantidad de cada tipo de resultado) para el resumen de `/resultados`.
- `GET /api/scans/:id`: devuelve un informe y los resultados de cada herramienta, en orden
  de ejecución, también con `sources`.
- `GET /success.mp3`: aviso sonoro que suena al terminar un escaneo.
- `GET /screenshots/:name`: sirve una captura de `data/screenshots` (requiere sesión).
- `GET /f/:id`: sirve un JSON exportado por burningbase desde `data/burningbase` (requiere sesión).
- `DELETE /api/scans/:id`: borra un escaneo y sus hallazgos.
- `DELETE /api/scans`: borra todos los escaneos y sus hallazgos.

## Scan

En `/scan` hay un input de dominio arriba, un botón **Scan** y los módulos con checkbox. Los
módulos disponibles aparecen marcados por defecto; los que faltan se muestran en gris y no se
pueden marcar (el tooltip indica qué binario o ruta falta). La comprobación cubre tanto binarios
del `PATH` como rutas propias, como `~/reconftw/reconftw.sh`. Los grupos se organizan en tres
bloques colapsables, abiertos por defecto: **Reconocimiento horizontal** (Subdominios, Dominios,
DNS + IP con `dig`/`whois`/`IP`/`Reverse WHOIS`/`RIPE`/`ASN`/`Rangos RADB`/`Rangos WHOIS`, Crawlers e Integral), **Reconocimiento vertical**
(la tarjeta **Puertos y servicios** con Nmap; al tener un solo módulo, no lleva botón
**Seleccionar todos**) y **Extras** (Firebase con burningbase y Screenshots con gowitness, al final
de todo). Dentro de la tarjeta de nmap,
están los perfiles `quick`, `hosts`, `deep`, `service`, `full` y `custom`, puertos, timing
(`-T0`…`-T5`), timeouts general y por host, todas las banderas de nmap-atlas agrupadas por técnica,
servicios/SO, descubrimiento/puertos y DNS/red/salida. Para reducir la altura, los scripts NSE van
apilados debajo de **Servicios y sistema operativo** y **DNS, red y salida** debajo de
**Descubrimiento y puertos**, compartiendo cada pareja el mismo ancho que los otros grupos. Los
campos de zombie (`-sI`) y relay (`-b`) solo aparecen al marcar esas opciones. Dentro del grupo de
scripts, cada NSE se elige con checkbox y un filtro por nombre, categoría o descripción; `-sC` y
`--script=` son alternativas. El campo **Comando** se
reconstruye en tiempo real a medida que se marcan opciones y muestra el comando final, sin `-oN`.
Las capturas se gestionan desde el módulo `gowitness` de **Extras**, no desde nmap.
Al pasar el ratón (o al enfocar con el teclado) cada módulo muestra una descripción de qué
hace, basada en los repositorios originales de las herramientas, y una indicación de su
velocidad con un color distinto para cada categoría: **rápido** (verde), **normal** (rosa),
**lento** (amarillo), **extremadamente lento** (rojo) y **varía dependiendo del sitio** (azul).
La clasificación actual es: `cero`, `analyticsrelationships`, `subfinder`, `assetfinder`,
`Reverse WHOIS`, `RIPE` y `dig` rápidos; `shuffledns`, `ctfr` y `whois` normales (fuerza bruta sobre la wordlist editable, consulta
a crt.sh y respuesta del servidor WHOIS respectivamente);
`Sublist3r` lento (consulta a varios motores con esperas); `katana` extremadamente lento (crawling);
`gau` varía según cuántas URLs históricas haya en cada proveedor;
los cuatro modos de `reconftw` extremadamente lentos (subdominios, pasivo, web o recon completo); `nmap` varía según el perfil, los puertos
y el tamaño de la red; `gowitness` extremadamente lento (capturas full-page de todos los hosts
hallados); y
`alterx + dnsx` y `crt.sh + httpx` varían según los subdominios semilla, las pasadas iterativas
o cuántos hosts haya que probar.

Si un módulo falla, su error se guarda en su propia fila del informe y la cola sigue con los
demás módulos. El lanzamiento termina con el badge **Error**, pero conserva todos los hallazgos
obtenidos; los fallos se ven en **Errores** del Informe, en el bloque Raw del módulo y en el nodo
correspondiente de `/scan`.

Debajo de los módulos hay un esquema de nodos con el estilo de nmap-atlas que se actualiza al
marcar o desmarcar checkboxes: cada herramienta aparece numerada en el orden real de ejecución
(subdominios y `whois` en rosa, dominios en verde, `dig` en verde lima, crawlers en azul y los
cuatro módulos de `reconftw` en amarillo), con un icono SVG según el tipo en
lugar de iniciales. Los nodos se colocan en rejilla: todas las filas van de
izquierda a derecha y el salto a la fila siguiente es un único enlace de retorno que baja por la
derecha, cruza por el hueco entre filas y entra por la izquierda. Así se aprovecha el espacio
vertical y el esquema se ve completo sin scroll horizontal (de 4 a 1 columnas según el ancho
disponible). Durante un lanzamiento el nodo
activo se resalta y su conector se anima; los ya terminados se marcan en verde. Los módulos de
**DNS + IP** (`dig`, `whois`, `IP`, `Reverse WHOIS`, `RIPE`, `ASN`, `Rangos RADB` y `Rangos WHOIS`)
se ejecutan primero, antes de Subdominios, Dominios, Crawlers e Integral. `alterx + dnsx` va al final del
reconocimiento horizontal porque parte de los subdominios encontrados por los demás módulos; y
`nmap` va después de todo el horizontal, antes de `gowitness`, tanto en el esquema como en la cola
real enviada a `/api/scan`.

El módulo `shuffledns` ejecuta:

```sh
shuffledns -mode bruteforce -d <target> -w wordlist.txt -r <resolvers de SQLite> -silent
```

El módulo `subfinder` ejecuta:

```sh
subfinder -d <target> -silent
```

El módulo `assetfinder` ejecuta:

```sh
assetfinder --subs-only <target>
```

El módulo `Sublist3r` ejecuta (sin su modo de fuerza bruta):

```sh
sublist3r -d <target> -n
```

El módulo `Reverse WHOIS` no consulta la web: extrae el nombre principal del objetivo (sin `www`,
subdominios ni TLD, incluyendo sufijos compuestos como `.com.es`) y genera el enlace, que aparece en
una sección **Reverse Whois** propia con el texto **ViewDNS** (clicable, `target="_blank"`):

```text
https://viewdns.info/reversewhois/?q=<nombre principal>
```

El módulo `RIPE` sigue el mismo patrón: no consulta la web, usa el nombre principal del objetivo y
deja la consulta en una sección **RIPE** propia con el texto **ripe.net**:

```text
https://apps.db.ripe.net/db-web-ui/query?bflag=false&dflag=false&rflag=true&searchtext=<nombre principal>&source=RIPE
```

El módulo `analyticsrelationships` ejecuta:

```sh
analyticsrelationships --url https://<target> --chain-mode
```

El módulo `dig` consulta los registros CNAME, MX, NS y SOA y se queda con los nombres de host
que aparecen en ellos (descarta IPs y deduplica):

```sh
dig +short <target> CNAME
dig +short <target> MX
dig +short <target> NS
dig +short <target> SOA
```

El módulo `digip` (etiqueta **IP**, en **Reconocimiento horizontal → DNS + IP**) obtiene las
direcciones IP del dominio:

```sh
dig +short <target>
```

Solo conserva las líneas que son direcciones IPv4 o IPv6 válidas y las deduplica; sus resultados
aparecen en la sección **Direcciones IP** del informe y se guardan en `data/digip-output.txt`.

El módulo `whois` lee los servidores de nombres y el WHOIS de referencia:

```sh
whois <target>
```

Si `whois` cierra la conexión al final (`fgets: Conexión reinicializada por la máquina remota`) y
termina con código distinto de 0 pero stdout ya contiene el registro, se conservan los datos y el
módulo no se marca como error. Solo falla si no hay salida útil.

Los servidores de nombres y el WHOIS de referencia siguen apareciendo como dominios relacionados
en la sección **Dominios**. Además, el registro completo se muestra en su propia sección **WHOIS**
con los campos legibles: dominio, registry ID, registrador, servidor y URL del WHOIS, fechas de
creación/actualización/caducidad, estados del dominio, IANA ID, contactos de abuso, DNSSEC,
servidores de nombres y última actualización de la base. Se descartan los avisos legales y las
líneas que no son campos del registro.

`dig` y `whois` guardan sus dominios en `data/dig-output.txt` y `data/whois-output.txt`; el archivo
de `whois` incluye también los campos del registro.

El módulo `asn` (etiqueta **ASN**, dentro de **DNS + IP** en el reconocimiento horizontal) obtiene las
IPs del dominio y consulta el whois de cada una:

```sh
dig +short <target>
whois <ip>
```

De toda la salida extrae únicamente el identificador del sistema autónomo (`AS` seguido de
dígitos), lo deduplica y lo muestra limpio en la sección **ASN** del informe, sin prefijos como
`origin:`; se guarda en `data/asn-output.txt`.

Los rangos IPv4 se obtienen con dos métodos separados, cada uno con su propio módulo en
**DNS + IP**:

- `radb` (etiqueta **Rangos RADB**) consulta RADB por el origen de cada ASN:

```sh
whois -h whois.radb.net -- '-i origin AS<ASN>'
```

  Extrae los rangos en formato CIDR que RADB registra para ese ASN y los guarda en
  `data/radb-output.txt`. No depende de marcar **ASN**: si ese módulo ya se ejecutó en el mismo
  lanzamiento reutiliza sus ASN; si no, obtiene el ASN de las IPs con `whois`.

- `ipranges` (etiqueta **Rangos WHOIS**) consulta el registro de cada IP:

```sh
whois -b <ip>
```

  Extrae los rangos IPv4 en CIDR que devuelve el registro de la IP y los guarda en
  `data/ipranges-output.txt`.

Ambos validan y deduplican los CIDR, comparten el tipo de resultado `iprange` y aparecen juntos en
la sección **Rangos IP** del informe; al pasar el ratón por cada rango se indica si procede de
**Rangos RADB** o de **Rangos WHOIS**.

El módulo `cero` ejecuta:

```sh
cero -d <target>
```

El módulo `katana` crawlea el target y aprovecha el mismo archivo de salida para dos cosas:
pasa las URLs por `unfurl` para quedarse con los dominios únicos y guarda también todas las
URLs del crawl, completas y deduplicadas:

```sh
echo <target> | katana -silent -jc -o katanaoutput.txt -kf robotstxt,sitemapxml
cat katanaoutput.txt | unfurl --unique domains
```

Los dominios se guardan en `data/katana-output.txt` y las URLs en
`data/katana-urls-output.txt`. Katana no admite los valores de `-kf` separados por comas en su
versión actual, así que el módulo pasa `-kf robotstxt -kf sitemapxml` (equivalente).

El módulo `gau` recupera URLs históricas del dominio desde AlienVault OTX, Wayback Machine,
Common Crawl y URLScan, y las guarda completas y deduplicadas en `data/gau-output.txt`:

```sh
gau --threads 5 target.com --o gauoutput.txt
```

### ReconFTW

*CUIDADO* con el modo activo de ReconFTW, puede ser detectado como un ataque de denegación de servicio.

- [Repositorio](https://github.com/six2dez/reconftw)

ReconFTW se expone como cuatro módulos independientes, uno por modo:

| Módulo | Comando | Qué hace |
| --- | --- | --- |
| **ReconFTW · Subdominios** | `./reconftw.sh -d target.com -s` | Subdominios + web probing. Es el recomendado y el único marcado por defecto. |
| **ReconFTW · Pasivo** | `./reconftw.sh -d target.com -p` | OSINT y enumeración pasiva, sin fuerza bruta ni web probing completo. |
| **ReconFTW · Web** | `./reconftw.sh -d target.com -w` | Web probing y análisis web (tecnologías, WAF, nuclei, fuzzing). |
| **ReconFTW · Completo** | `./reconftw.sh -d target.com -r` | Recon completo: OSINT, subdominios, web, nuclei y fuzzing. |

Los cuatro ejecutan el script desde `~/reconftw` y leen la carpeta que ReconFTW crea en
`~/reconftw/Recon/<target>`. Importan los subdominios de `subdomains/subdomains.txt` y, si el
proceso se cortó, de los intermedios de `.tmp` y de la propia salida; las URLs salen de
`webs/webs_all.txt` y `webs/url_extract.txt`, deduplicadas y conservadas tal cual. Todo se guarda
en `data/reconftw-output.txt`. Si no hay ni un hallazgo antes de la interrupción, el módulo marca
el error en el informe. Los modos Pasivo, Web y Completo no vienen marcados por defecto porque
pueden tardar horas o repetir trabajo ya hecho.

### nmap

- [Repositorio de referencia de las opciones](https://github.com/nmap-atlas/nmap-atlas)

Acepta como objetivo nombres de host, IP, CIDR, rangos y URLs completas (`https://...`), útiles
para módulos como burningbase. Los objetivos escritos en líneas distintas se lanzan como informes
independientes, también cuando nmap está marcado. Los perfiles son los mismos de nmap-atlas:

| Perfil | Banderas |
| --- | --- |
| `quick` | `-F --open` |
| `hosts` | `-sn -n --max-retries=1` |
| `deep` | `-sn -PR -PE -PP -PM -PS80,443,5223 -PA80,443 -PU5353,1900 -n --max-retries=2` |
| `service` | `-sV -sC --open` (por defecto) |
| `full` | `-sV -sC -O -p-` |
| `custom` | sin banderas de perfil; las elige el usuario |

El comando se construye con una allowlist y se pasa a `Bun.spawn` como array, sin shell:

```sh
nmap -sV -sC --open -T4 -oX - -oN <temporal>/nmap.nmap <target>
```

El campo **Comando** del formulario se actualiza en tiempo real y omite `-oN`. El timeout general
mata el proceso y el de host se pasa como
`--host-timeout`. Se aplican las exclusividades del formulario (una sola técnica TCP, `-sU` frente
a `-sO`, `-sn`/`-sL` sin escaneo de puertos, `-n` frente a `-R`, `-Pn` sin sondas de descubrimiento,
`-p-` se descarta si hay puertos concretos y `-sL` conserva solo `-n`/`-R`/`-6`). El XML se lee de
stdout y la salida normal se guarda en un temporal; se guarda un JSONL en
`data/nmap-output.txt` con una línea `summary`, una por `host` y una `raw` con `-oN`.

La visualización **Informe** es escrita, sin nodos ni grafos, y no incluye el resumen del escaneo
ni la salida raw: esa información queda únicamente en la vista **Raw**. Los resultados se reparten
en secciones propias, como **Dominios** o **Subdominios**. La sección **Puertos** muestra una tabla
por host con las columnas Puerto, Estado, Servicio, Producto/versión y Motivo, y cada puerto se abre
de forma individual (cerrado por defecto) para ver su detalle (servicio, producto, versión, motivo
y scripts NSE); los recuentos agregados de puertos (por ejemplo, `976 puertos filtered`) también van
en esta sección. La vista **Raw** incluye el comando, el resumen, los hosts y la salida `-oN`.


### burningbase

- [Repositorio](https://github.com/datadiego/burningbase)

Se ejecuta en **Extras**, antes de las capturas. Toma el objetivo como dominio o URL (se le
antepone `https://` si falta) y lanza el modo activo `full-scan`:

```sh
burningbase -m full-scan -U https://target.com
```

*CUIDADO*: prueba autenticación anónima y por email contra Firebase y consulta Realtime Database y
Firestore, por lo que genera tráfico real contra el proyecto. Los hallazgos (`[OK]` y el resumen)
se limpian de ANSI y se guardan en `data/burningbase-output.txt`; los JSON que exporta la
herramienta (`config.json`, credenciales, Realtime y Firestore) quedan en
`data/burningbase/<lanzamiento>/`. En la sección **Firebase** del informe se listan los hallazgos
y cada JSON aparece en un bloque plegable con su contenido formateado y un enlace **Abrir JSON**
(`/f/:id`) para verlo aparte. Se instala desde **Configuración → Módulos** con el botón
**Instalar**, que descarga el binario release de Linux x64 en `~/.local/bin/burningbase` sin sudo.

### gowitness

- [Repositorio](https://github.com/sensepost/gowitness)

Se ejecuta siempre al final, después de todos los módulos de reconocimiento. Recoge el objetivo
(si es una URL completa conserva su path y query) y todos los dominios/subdominios guardados para
ese lanzamiento, y entra con Chrome headless a cada uno para intentar una captura **full-page**:

```sh
gowitness scan file -f hosts.txt --no-http --port 0 --screenshot-fullpage \
  --screenshot-format png --screenshot-path data/screenshots \
  --write-jsonl --write-jsonl-file resultados.jsonl
```

Las imágenes se guardan en `data/screenshots` y en el informe aparecen en una sección **Capturas**
con una miniatura por captura en cuadrícula de dos por fila, la URL de origen como título visible
debajo de la imagen (y también en el tooltip). Las imágenes se sirven por `/s/:id`, con el nombre
de archivo codificado en base64url, para que los filtros de publicidad del navegador no bloqueen la
carga por palabras como `publicidad` o `marketing` presentes en el nombre; `/screenshots/<archivo>`
sigue disponible y ambas rutas requieren sesión. Las miniaturas se cargan con `loading="lazy"`
y sus respuestas llevan `ETag`/`Last-Modified` con `Cache-Control: private, no-cache`: el navegador
reutiliza la captura ya descargada y solo la revalida (304) cuando cambia. Las miniaturas tienen
un alto fijo de 180 px (130 px en móvil) y recortan desde arriba con `object-fit: cover`, para que
las capturas muy altas no desajusten el resto de la fila.
Los hosts que no responden se omiten sin detener el lanzamiento.

El módulo `alterx` toma como semilla los subdominios ya guardados para el objetivo y genera
permutaciones, que `dnsx` resuelve para quedarse con las activas:

```sh
cat subdominios.txt | alterx | dnsx
```

`alterx` se ejecuta siempre al final del escaneo y repite la tubería usando cada subdominio
nuevo como semilla, hasta que una pasada no aporta hallazgos inéditos (máximo 5 pasadas y
1000 permutaciones por pasa). `dnsx` usa los resolvers validados de la base si los hay.
Si no hay subdominios guardados, ejecuta primero `shuffledns`.

El módulo `crtsh` consulta cuatro fuentes de Certificate Transparency en paralelo (crt.sh,
certspotter, crt.name y Shodan CTL) y filtra los subdominios encontrados con `httpx`:

```sh
crt.sh -d <target> -q | httpx -silent
```

La versión instalada es la v3 en Go de `github.com/az7rb/crt.sh` (el binario se llama
`crt.sh`); `-q` da salida limpia, sin los mensajes de progreso. `httpx` devuelve URLs y el
módulo se queda con el hostname, deduplicado.

El módulo `ctfr` usa el script Python de `UnaPibaGeek/ctfr`, que consulta `crt.sh` sin
wordlist ni fuerza bruta:

```sh
ctfr -d <target>
```

El script imprime una cabecera y las líneas `[-] <subdominio>`; el módulo se queda con esos
valores, quita el prefijo `*.` de los wildcards y deduplica. Los avisos de Python se silencian y,
si crt.sh responde que no hay información (por rate limiting o una caída temporal), se reintenta
hasta tres veces con esperas de 2 y 4 segundos antes de dar el error por definitivo.

La salida de cada módulo se muestra en la página, se guarda en
`data/<modulo>-output.txt` y cada escaneo se registra en la tabla `scans` de SQLite con su
target, módulo y fecha. Cada módulo declara qué tipo de resultado produce
(`shuffledns`, `subfinder`, `assetfinder`, `Sublist3r`, `alterx`, `crtsh` y `ctfr` → subdominios,
`analyticsrelationships`, `cero`, `dig` y
`katana` → dominios; `whois` además del registro WHOIS, `katana` también produce URLs del crawl,
`gau` → URLs,
`Reverse WHOIS` → `reversewhois`, `RIPE` → `ripe`, los cuatro `reconftw*` → subdominios y URLs y
`gowitness` → `screenshot`, `nmap` → `nmap`, `burningbase` → `firebase`) y se guarda en
`scans.module_type`. Los hallazgos se guardan clasificados en `scan_results` como
`domain`, `subdomain`, `url`, `reversewhois`, `ripe`, `screenshot`, `nmap`, `firebase`, `ip`, `asn`, `iprange` o `whois` (las URLs conservan mayúsculas,
query y fragmentos). En
`/resultados` aparece una entrada por lanzamiento (target y hora) con el informe total de todos
sus módulos: `Tiempo total` (suma de lo que tardó cada módulo), recuento de
dominios/subdominios y bloques separados con título por tipo, incluidos **WHOIS**, **URLs (N)**,
**Reverse Whois**, **RIPE** y **Capturas** cuando hay. Al pasar el ratón por un dato, un
tooltip indica el módulo o módulos que lo produjeron (por ejemplo `Fuente: dig, whois`); los
valores con fuente llevan un subrayado punteado. Los informes
anteriores a esta medición muestran el tiempo como `desconocido`. Los módulos de un mismo
lanzamiento comparten `groupId`, por
eso se muestran agrupados y **Borrar** elimina el informe completo. El panel tiene además
**Borrar todos**.

Bajo el target de cada informe, antes de abrir el informe completo, aparece un resumen compacto
por módulo: una etiqueta por herramienta con sus recuentos (`subfinder 12 subdominios`,
`nmap 3 registros`, `reconftw 8 subdominios · 4 URLs`), el módulo en curso o pendiente cuando el
lanzamiento sigue activo, y un aviso de error o de módulos sin resultados. Estos recuentos salen
de `module_summary`, que `getScanGroups()` calcula por fila de `scans` sin leer los valores
completos.

En el campo **Objetivo** se escribe un objetivo por línea. Cada uno se valida y se lanza como un
lanzamiento independiente con los mismos módulos marcados, exactamente igual que si se enviaran
uno a uno: tienen su propio `groupId`, su propia entrada en `/resultados` y se pueden borrar por
separado. Los objetivos repetidos se ignoran. Al enviar varios, la app abre
`/resultados?scan=<primer grupo>` para seguir el estado de todos desde la lista.

El campo tiene el mismo alto que antes con una sola línea, crece hasta cinco líneas cuando hay
varios objetivos y el resto se consulta con scroll. Se aceptan dominios, IP, CIDR, rangos y URLs
completas, mezclados en la misma lista.

El informe conserva el objetivo tal como se escribió, pero cada módulo recibe el formato que
entiende su herramienta: DNS, WHOIS, `dig`, `nmap`, `gau`, ReconFTW y el resto de enumeradores
reciben solo el hostname; `katana` y `analyticsrelationships` reciben la URL completa con su path
y query; `burningbase` y `gowitness` conservan la URL original para escanear o capturar esa ruta.
Así una misma lista puede mezclar `https://app.example.com/login` con `example.com` sin que las
herramientas que no aceptan URLs fallen.

El escaneo se ejecuta en segundo plano: al lanzarlo se crea su informe en `scan_runs` con estado
`running`, que aparece sombreado y con la etiqueta **En curso** en `/resultados` (se actualiza
solo cada 2,5 s mientras haya un lanzamiento en curso). La lista y el detalle conservan los nodos
ya pintados y solo reconstruyen lo que cambia, para no volver a pedir las capturas en cada
actualización; las respuestas HTML/JSON se comprimen con gzip. Al hacer clic en un informe **En curso** se vuelve a `/scan?scan=<groupId>` con la salida
de los módulos ya terminados, los pendientes marcados y los checkboxes de ese lanzamiento
seleccionados; el módulo que se está ejecutando aparece resaltado. Al terminar, el informe deja
de estar sombreado, suena `success.mp3` (servido en `/success.mp3`) y, si se lanzó desde `/scan`,
la app va a `/resultados?scan=<groupId>` con ese informe abierto y resaltado.

Al hacer clic en un informe terminado se abre su vista detalle en `/resultados/<id>`, con un
selector **Informe / Raw** inspirado en el `layout-switch` de nmap-atlas. **Informe** muestra el
tiempo total, los recuentos y los dominios, subdominios, URLs y capturas agregados; **Raw** muestra
un bloque por herramienta en orden de ejecución (`id ASC`), con `Dominios:`, `Subdominios:`,
`URLs:` y `Capturas:`, y un botón **Copiar** por bloque. Todos los bloques aparecen cerrados y el botón
**Abrir todos** / **Colapsar todos** permite alternarlos a la vez. El modo se guarda en la URL
(`?view=raw`) para
poder compartirlo; los textos se construyen con `textContent`, sin inyectar HTML.
La wordlist por defecto es `wordlist.txt` (editable). Requiere `shuffledns`, `massdns`,
`subfinder`, `assetfinder`, `Sublist3r`, `analyticsrelationships`, `cero`, `dig`, `whois`, `katana`,
`gau`, `gowitness`, `nmap`, `unfurl`, `alterx`, `dnsx`, `crt.sh`, `httpx`, `ctfr`, Python 3 con `requests` y
ReconFTW clonado en `~/reconftw`. Cada uno
se instala desde **Configuración → Módulos**; los que necesitan sudo muestran ahí sus comandos.

En pantallas estrechas (≤720 px) las pestañas se ocultan y se abre un menú burger con los mismos
enlaces y **Salir**; el header queda en 64 px y el logo de 100 px sobresale por debajo.
