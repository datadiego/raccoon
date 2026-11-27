import type { Context } from "hono";
import { getRun, getScansByGroup } from "../models/db";

/** Devuelve el estado de un lanzamiento y los resultados parciales de sus módulos. */
export function show(c: Context) {
  const id = c.req.param("id")?.trim();
  const run = id ? getRun(id) : null;
  if (!run) {
    return c.json({ error: "No se encontró ese escaneo." }, 404);
  }
  return c.json({ run, scans: getScansByGroup(run.id) });
}
