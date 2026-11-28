/** Sirve los logos de la app. */
export function logo() {
  return new Response(Bun.file(`${import.meta.dir}/../../logo.png`), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-cache",
    },
  });
}

export function logoMinimal() {
  return new Response(Bun.file(`${import.meta.dir}/../../logo-minimal.png`), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-cache",
    },
  });
}
