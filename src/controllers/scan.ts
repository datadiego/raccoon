import type { Context } from "hono";
import { buildNmapArgs, parseNmapOptions, type NmapOptions } from "../models/nmap";
import { startScan } from "../models/runner";
import { orderModules, parseTarget, scanModules, ScanError } from "../models/scan";

export async function scan(c: Context) {
  let body: { target?: unknown; modules?: unknown; groupId?: unknown; options?: unknown };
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

  const options: Record<string, unknown> = {};
  let nmapOptions: NmapOptions | undefined;
  if (body.options && typeof body.options === "object" && !Array.isArray(body.options)) {
    const incoming = body.options as Record<string, unknown>;
    if (incoming.nmap !== undefined) {
      try {
        nmapOptions = parseNmapOptions(incoming.nmap);
        options.nmap = nmapOptions;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return c.json({ error: message }, 400);
      }
    }
  }

  try {
    const target = parseTarget(body.target);
    if (nmapOptions) {
      // Valida también el comando personalizado antes de lanzar el informe.
      try {
        buildNmapArgs(nmapOptions, target);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return c.json({ error: message }, 400);
      }
    }
    const groupId =
      typeof body.groupId === "string" && body.groupId.trim()
        ? body.groupId.trim()
        : `scan-${crypto.randomUUID()}`;

    const ordered = orderModules(selected);
    startScan(groupId, target, ordered, options);

    return c.json({ ok: true, groupId, target, modules: ordered });
  } catch (error) {
    if (error instanceof ScanError) {
      return c.json({ error: error.message }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    return c.json({ error: message }, 500);
  }
}
