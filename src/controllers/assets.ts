import type { Context } from "hono";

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

async function serveScreenshot(c: Context, name: string) {
  if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes("..")) {
    return new Response("No encontrado", { status: 404 });
  }

  const file = Bun.file(`${import.meta.dir}/../../data/screenshots/${name}`);
  if (!(await file.exists())) {
    return new Response("No encontrado", { status: 404 });
  }

  const contentType = name.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";
  const etag = `"${file.size.toString(16)}-${file.lastModified.toString(16)}"`;
  const headers = {
    "Content-Type": contentType,
    // Se revalida con ETag: si la captura no cambió, la respuesta es un 304 mínimo.
    "Cache-Control": "private, no-cache",
    "ETag": etag,
    "Last-Modified": new Date(file.lastModified).toUTCString(),
  };

  if (c.req.header("if-none-match") === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(file, { headers });
}

/** Sirve las capturas generadas por gowitness, protegidas por la sesión de la app. */
export function screenshot(c: Context) {
  return serveScreenshot(c, (c.req.param("name") ?? "").trim());
}

/**
 * Ruta neutra para las miniaturas: el nombre va en base64url, así que los filtros
 * de publicidad no ven palabras como «publicidad» o «marketing» en la petición.
 */
export function screenshotById(c: Context) {
  const id = (c.req.param("id") ?? "").trim();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return new Response("No encontrado", { status: 404 });
  }

  let name: string;
  try {
    const base64 = id.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - id.length % 4) % 4);
    name = atob(base64);
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
  return serveScreenshot(c, name);
}

/** Sirve un JSON exportado por burningbase, validando cada segmento de la ruta. */
export async function firebaseResource(c: Context) {
  const id = (c.req.param("id") ?? "").trim();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return new Response("No encontrado", { status: 404 });
  }

  let relative: string;
  try {
    const base64 = id.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - id.length % 4) % 4);
    relative = atob(base64);
  } catch {
    return new Response("No encontrado", { status: 404 });
  }

  const parts = relative.split("/");
  if (!parts.length || parts.some((part) => !/^[A-Za-z0-9._-]+$/.test(part) || part === "..")) {
    return new Response("No encontrado", { status: 404 });
  }

  const file = Bun.file(`${import.meta.dir}/../../data/burningbase/${relative}`);
  if (!(await file.exists())) {
    return new Response("No encontrado", { status: 404 });
  }

  return new Response(file, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": "inline",
      "Cache-Control": "no-cache",
    },
  });
}
