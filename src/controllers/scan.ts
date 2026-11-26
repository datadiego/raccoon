import type { Context } from "hono";
import { saveScan } from "../models/db";
import { parseTarget, scanModules, ScanError } from "../models/scan";

export async function scan(c: Context) {
  let body: { target?: unknown; modules?: unknown };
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
    const scans = [];

    for (const module of selected) {
      const definition = scanModules[module];
      const findings = await definition.run(target);
      scans.push(saveScan(target, module, definition.resultType, findings));
    }

    return c.json({
      ok: true,
      target,
      scans,
      count: scans.reduce(
        (total, item) => total + item.results.domain.length + item.results.subdomain.length,
        0
      ),
    });
  } catch (error) {
    if (error instanceof ScanError) {
      return c.json({ error: error.message }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    return c.json({ error: message }, 500);
  }
}
