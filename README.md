# raccoon

Herramienta de reconocimiento con interfaz web. Por ahora incluye la pestaña de
**resolvers**: valida una lista de servidores DNS con `resolvalid` y guarda los
válidos en SQLite.

## Uso

Necesitas Bun y el binario `resolvalid` en el `PATH`.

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
- `src/models/`: persistencia en SQLite y lógica de validación con `resolvalid`.
- `src/views/`: HTML y estilos.
- `src/controllers/`: manejo de peticiones y respuestas.
- `src/index.ts`: enrutador con Hono.

## Rutas

- `GET /resolvers`, `/scan`, `/resultados`: interfaz HTML.
- `POST /api/resolvers/validate` con `{ "url": "..." }`: valida y guarda.
- `GET /api/resolvers`: lista los resolvers guardados.
- `DELETE /api/resolvers`: vacía la lista.
