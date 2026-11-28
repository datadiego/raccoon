import type { Context } from "hono";
import { startScan } from "../models/runner";
import { orderModules, parseTarget, scanModules, ScanError } from "../models/scan";

export async function scan(c: Context) {
  let body: { target?: unknown; modules?: unknown; groupId?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  if (!Array.isArray(body?.modules) || body.modules.length === 0) {
    return c.json({ error: "Selecciona al menos un módulo." }, 400);
  }

  const selected = body.modules.filter(
    (module): module is string =>
      typeof module === "string" && module in scanModules
  );
  if (selected.length === 0) {
    return c.json({ error: "Ninguno de los módulos seleccionados es válido." }, 400);
  }

  try {
    const target = parseTarget(body.target);
    const groupId =
      typeof body.groupId === "string" && body.groupId.trim()
        ? body.groupId.trim()
        : `scan-${crypto.randomUUID()}`;

    const ordered = orderModules(selected);
    startScan(groupId, target, ordered);

    return c.json({ ok: true, groupId, target, modules: ordered });
  } catch (error) {
    if (error instanceof ScanError) {
      return c.json({ error: error.message }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    return c.json({ error: message }, 500);
  }
}
