/** Sirve el logo de la pantalla de acceso. */
export function logo() {
  return new Response(Bun.file(`${import.meta.dir}/../../logo.png`), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-cache",
    },
  });
}
