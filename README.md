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
- `POST /api/scan` con `{ "target": "target.com", "modules": ["shuffledns"] }`: lanza los
  módulos seleccionados (`shuffledns`, `analyticsrelationships` y `cero`).
- `GET /api/scans`: devuelve los escaneos guardados con sus resultados.

## Scan

En `/scan` hay un input de dominio arriba, un botón **Scan** y los módulos con checkbox.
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

La salida de cada módulo se muestra en la página, se guarda en
`data/<modulo>-output.txt` y cada escaneo se registra en la tabla `scans` de SQLite con su
target, módulo y fecha. Cada módulo declara qué tipo de resultado produce
(`shuffledns` → subdominios, `analyticsrelationships` y `cero` → dominios) y se guarda en
`scans.module_type`. Los hallazgos se guardan clasificados en `scan_results` como
`domain` o `subdomain`. En `/resultados` aparece una lista con target y hora; al pulsar
sobre uno se despliegan los resultados en bloques separados con título por tipo.
La wordlist por defecto es `wordlist.txt` (editable). Requiere `shuffledns`, `massdns`,
`analyticsrelationships` y `cero`.
