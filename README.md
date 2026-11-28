# raccoon

Herramienta de reconocimiento con interfaz web: valida resolvers DNS con
`resolvalid`, lanza escaneos en segundo plano y permite navegar los resultados
tanto como informe agregado como por la salida de cada herramienta.

## Uso

Necesitas Bun y los binarios en el `PATH`. En Fedora: `bash install/fedora.sh`.

```sh
bun install
bun run dev      # o: bun run start
```

Abre http://localhost:3000/resolvers y pulsa **Validar**: el formulario ya trae
por defecto `https://github.com/takuya/public_dns_list/blob/master/public_dns_ip_list.txt`.
La lista debe contener direcciones IP, una por línea. Las URLs de GitHub con
`/blob/` se convierten automáticamente a `raw.githubusercontent.com`.

El comando ejecutado es:

```sh
resolvalid -u <url> -o <archivo temporal> -to 5s
```

Los resultados se guardan en la tabla `resolvers` de `data/raccoon.sqlite`.
El esquema vive en `db/schema.sql` y `db/init.ts` recrea la base al arrancar el
servidor si el archivo no existe (también se puede ejecutar con `bun run db:init`).

## Estructura (MVC)

- `db/`: esquema SQL e inicialización de la base.
- `src/models/`: persistencia en SQLite y lógica de los módulos de escaneo.
- `src/views/`: HTML y estilos.
- `src/controllers/`: manejo de peticiones y respuestas.
- `src/index.ts`: enrutador con Hono.

## Rutas

- `GET /resolvers`, `/scan`, `/resultados`, `/resultados/:id`: interfaz HTML.
- `POST /api/resolvers/validate` con `{ "url": "..." }`: valida y guarda.
- `GET /api/resolvers`: lista los resolvers guardados.
- `DELETE /api/resolvers`: vacía la lista.
- `POST /api/scan` con `{ "target": "target.com", "modules": ["shuffledns"] }`: crea el informe
  y lanza los módulos en segundo plano (`shuffledns`, `alterx`, `crtsh`, `ctfr`,
  `analyticsrelationships`, `cero`, `katana` y `gau`); responde enseguida con
  `{ "groupId", "target", "modules" }`.
- `GET /api/scan-runs/:id`: estado del lanzamiento (`running`/`done`/`error`, módulo actual) y
  resultados parciales.
- `GET /api/scans`: devuelve los informes guardados, con su estado y resultados.
- `GET /api/scans/:id`: devuelve un informe y los resultados de cada herramienta, en orden
  de ejecución.
- `GET /success.mp3`: aviso sonoro que suena al terminar un escaneo.
- `DELETE /api/scans/:id`: borra un escaneo y sus hallazgos.
- `DELETE /api/scans`: borra todos los escaneos y sus hallazgos.

## Scan

En `/scan` hay un input de dominio arriba, un botón **Scan** y los módulos con checkbox. Los
módulos cuyos binarios están instalados aparecen marcados por defecto; los que faltan se muestran
en gris y no se pueden marcar (el tooltip indica qué binario falta).
Al pasar el ratón (o al enfocar con el teclado) cada módulo muestra una descripción de qué
hace, basada en los repositorios originales de las herramientas, y una indicación de su
velocidad con un color distinto para cada categoría: **rápido** (verde), **normal** (rosa),
**lento** (amarillo), **extremadamente lento** (rojo) y **varía dependiendo del sitio** (azul).
La clasificación actual es: `cero` y `analyticsrelationships` rápidos; `shuffledns` y `ctfr`
normales (fuerza bruta sobre la wordlist editable y consulta a crt.sh respectivamente);
`katana` extremadamente lento (crawling);
`gau` varía según cuántas URLs históricas haya en cada proveedor; y
`alterx + dnsx` y `crt.sh + httpx` varían según los subdominios semilla, las pasadas iterativas
o cuántos hosts haya que probar.

Debajo de los módulos hay un esquema de nodos con el estilo de nmap-atlas que se actualiza al
marcar o desmarcar checkboxes: cada herramienta aparece numerada en el orden real de ejecución
(subdominios en rosa, dominios en verde y crawlers en azul), con un icono SVG según el tipo en
lugar de iniciales. Los nodos se colocan en rejilla: todas las filas van de
izquierda a derecha y el salto a la fila siguiente es un único enlace de retorno que baja por la
derecha, cruza por el hueco entre filas y entra por la izquierda. Así se aprovecha el espacio
vertical y el esquema se ve completo sin scroll horizontal (de 4 a 1 columnas según el ancho
disponible). Durante un lanzamiento el nodo
activo se resalta y su conector se anima; los ya terminados se marcan en verde. `alterx + dnsx`
va siempre al final porque parte de los subdominios encontrados por los demás módulos.

El módulo `shuffledns` ejecuta:

```sh
shuffledns -mode bruteforce -d <target> -w wordlist.txt -r <resolvers de SQLite> -silent
```

El módulo `analyticsrelationships` ejecuta:

```sh
analyticsrelationships --url https://<target> --chain-mode
```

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
(`shuffledns`, `alterx`, `crtsh` y `ctfr` → subdominios, `analyticsrelationships`, `cero` y
`katana` → dominios; `katana` también produce URLs del crawl, y `gau` → URLs) y se guarda en
`scans.module_type`. Los hallazgos se guardan clasificados en `scan_results` como
`domain`, `subdomain` o `url` (las URLs conservan mayúsculas, query y fragmentos). En
`/resultados` aparece una entrada por lanzamiento (target y hora) con el informe total de todos
sus módulos: `Tiempo total` (suma de lo que tardó cada módulo), recuento de
dominios/subdominios y bloques separados con título por tipo, incluido **URLs (N)**
cuando hay. Los informes
anteriores a esta medición muestran el tiempo como `desconocido`. Los módulos de un mismo
lanzamiento comparten `groupId`, por
eso se muestran agrupados y **Borrar** elimina el informe completo. El panel tiene además
**Borrar todos**.
El escaneo se ejecuta en segundo plano: al lanzarlo se crea su informe en `scan_runs` con estado
`running`, que aparece sombreado y con la etiqueta **En curso** en `/resultados` (se actualiza
solo). Al hacer clic en un informe **En curso** se vuelve a `/scan?scan=<groupId>` con la salida
de los módulos ya terminados, los pendientes marcados y los checkboxes de ese lanzamiento
seleccionados; el módulo que se está ejecutando aparece resaltado. Al terminar, el informe deja
de estar sombreado, suena `success.mp3` (servido en `/success.mp3`) y, si se lanzó desde `/scan`,
la app va a `/resultados?scan=<groupId>` con ese informe abierto y resaltado.

Al hacer clic en un informe terminado se abre su vista detalle en `/resultados/<id>`, con un
selector **Informe / Raw** inspirado en el `layout-switch` de nmap-atlas. **Informe** muestra el
tiempo total, los recuentos y los dominios, subdominios y URLs agregados; **Raw** muestra un
bloque por herramienta en orden de ejecución (`id ASC`), con `Dominios:`, `Subdominios:` y
`URLs:`, y un botón **Copiar** por bloque. Todos los bloques aparecen cerrados y el botón
**Abrir todos** / **Colapsar todos** permite alternarlos a la vez. El modo se guarda en la URL
(`?view=raw`) para
poder compartirlo; los textos se construyen con `textContent`, sin inyectar HTML.
La wordlist por defecto es `wordlist.txt` (editable). Requiere `shuffledns`, `massdns`,
`analyticsrelationships`, `cero`, `katana`, `gau`, `unfurl`, `alterx`, `dnsx`, `crt.sh`, `httpx`,
`ctfr` y Python 3 con `requests`.
