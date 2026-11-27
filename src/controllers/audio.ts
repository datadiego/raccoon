/** Sirve el aviso sonoro que se reproduce al terminar un escaneo. */
export function success() {
  return new Response(Bun.file(`${import.meta.dir}/../../success.mp3`), {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-cache",
    },
  });
}
