# raccoon

Herramienta de reconocimiento con interfaz web. Por ahora incluye la pestaña de
**resolvers**: valida una lista de servidores DNS con `resolvalid` y guarda los
válidos en SQLite.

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

- `GET /resolvers`, `/scan`, `/resultados`: interfaz HTML.
- `POST /api/resolvers/validate` con `{ "url": "..." }`: valida y guarda.
- `GET /api/resolvers`: lista los resolvers guardados.
- `DELETE /api/resolvers`: vacía la lista.
- `POST /api/scan` con `{ "target": "target.com", "modules": ["shuffledns"] }`: crea el informe
  y lanza los módulos en segundo plano (`shuffledns`, `alterx`, `crtsh`, `ctfr`,
  `analyticsrelationships`, `cero` y `katana`); responde enseguida con
  `{ "groupId", "target", "modules" }`.
- `GET /api/scan-runs/:id`: estado del lanzamiento (`running`/`done`/`error`, módulo actual) y
  resultados parciales.
- `GET /api/scans`: devuelve los informes guardados, con su estado y resultados.
- `GET /success.mp3`: aviso sonoro que suena al terminar un escaneo.
- `DELETE /api/scans/:id`: borra un escaneo y sus hallazgos.
- `DELETE /api/scans`: borra todos los escaneos y sus hallazgos.

## Scan

En `/scan` hay un input de dominio arriba, un botón **Scan** y los módulos con checkbox.
Al pasar el ratón (o al enfocar con el teclado) cada módulo muestra una descripción de qué
hace, basada en los repositorios originales de las herramientas, y una indicación de su
velocidad con un color distinto para cada categoría: **rápido** (verde), **normal** (rosa),
**lento** (amarillo), **extremadamente lento** (rojo) y **varía dependiendo del sitio** (azul).
La clasificación actual es: `cero` y `analyticsrelationships` rápidos; `shuffledns` y `ctfr`
normales (fuerza bruta sobre la wordlist editable y consulta a crt.sh respectivamente);
`katana` extremadamente lento (crawling); y
`alterx + dnsx` y `crt.sh + httpx` varían según los subdominios semilla, las pasadas iterativas
o cuántos hosts haya que probar.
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

El módulo `katana` crawlea el target y pasa las URLs por `unfurl` para quedarse con los
dominios únicos:

```sh
echo <target> | katana -silent -jc -o katanaoutput.txt -kf robotstxt,sitemapxml
cat katanaoutput.txt | unfurl --unique domains
```

Katana no admite los valores de `-kf` separados por comas en su versión actual, así que el
módulo pasa `-kf robotstxt -kf sitemapxml` (equivalente).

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
valores, quita el prefijo `*.` de los wildcards y deduplica.

La salida de cada módulo se muestra en la página, se guarda en
`data/<modulo>-output.txt` y cada escaneo se registra en la tabla `scans` de SQLite con su
target, módulo y fecha. Cada módulo declara qué tipo de resultado produce
(`shuffledns`, `alterx`, `crtsh` y `ctfr` → subdominios, `analyticsrelationships`, `cero` y
`katana` → dominios) y se guarda en
`scans.module_type`. Los hallazgos se guardan clasificados en `scan_results` como
`domain` o `subdomain`. En `/resultados` aparece una entrada por lanzamiento (target y hora)
con el informe total de todos sus módulos: `Tiempo total` (suma de lo que tardó cada módulo),
recuento de dominios/subdominios y bloques separados con título por tipo. Los informes
anteriores a esta medición muestran el tiempo como `desconocido`. Los módulos de un mismo
lanzamiento comparten `groupId`, por
eso se muestran agrupados y **Borrar** elimina el informe completo. El panel tiene además
**Borrar todos**.
El escaneo se ejecuta en segundo plano: al lanzarlo se crea su informe en `scan_runs` con estado
`running`, que aparece sombreado y con la etiqueta **En curso** en `/resultados` (se actualiza
solo). Al hacer clic en él se vuelve a `/scan?scan=<groupId>` con la salida de los módulos ya
terminados, los pendientes marcados y los checkboxes de ese lanzamiento seleccionados; el módulo
que se está ejecutando aparece resaltado. Al terminar, el informe deja de estar sombreado, suena
`success.mp3` (servido en `/success.mp3`) y, si se lanzó desde `/scan`, la app va a
`/resultados?scan=<groupId>` con ese informe abierto y resaltado.
La wordlist por defecto es `wordlist.txt` (editable). Requiere `shuffledns`, `massdns`,
`analyticsrelationships`, `cero`, `katana`, `unfurl`, `alterx`, `dnsx`, `crt.sh`, `httpx`,
`ctfr` y Python 3 con `requests`.
