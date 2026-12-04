import type { Context } from "hono";
import { buildNmapArgs, parseNmapOptions, type NmapOptions } from "../models/nmap";
import { startScan } from "../models/runner";
import { orderModules, parseTargets, scanModules, ScanError } from "../models/scan";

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
    const targets = parseTargets(body.target);
    if (nmapOptions) {
      // Valida también el comando personalizado antes de lanzar los informes.
      for (const target of targets) {
        try {
          buildNmapArgs(nmapOptions, target);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return c.json({ error: message }, 400);
        }
      }
    }
    const requestedGroupId =
      targets.length === 1 && typeof body.groupId === "string" && body.groupId.trim()
        ? body.groupId.trim()
        : "";

    const ordered = orderModules(selected);
    const groups = targets.map((target, index) => ({
      groupId: index === 0 && requestedGroupId
        ? requestedGroupId
        : `scan-${crypto.randomUUID()}`,
      target,
      modules: ordered,
    }));

    // Cada objetivo se lanza como un informe independiente, igual que si se
    // enviara una petición por separado.
    for (const group of groups) {
      startScan(group.groupId, group.target, group.modules, options);
    }

    const [first] = groups;
    return c.json({
      ok: true,
      groups,
      groupId: first.groupId,
      target: first.target,
      modules: ordered,
    });
  } catch (error) {
    if (error instanceof ScanError) {
      return c.json({ error: error.message }, 400);
    }
    const message = error instanceof Error ? error.message : String(error);
    return c.json({ error: message }, 500);
  }
}
