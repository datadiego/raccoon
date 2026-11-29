import type { Context } from "hono";
import {
  installModule as runInstall,
  isInstallable,
  missingFor,
  moduleTitles,
} from "../models/installer";

/** Instala un módulo concreto; el nombre viene de una whitelist, nunca del shell. */
export async function install(c: Context) {
  const module = c.req.param("module")?.trim() ?? "";
  if (!isInstallable(module)) {
    return c.json({ error: "Ese módulo no se puede instalar desde el menú." }, 400);
  }

  const missing = await missingFor(module);
  if (missing.length === 0) {
    return c.json({
      ok: true,
      message: `${moduleTitles[module] ?? module} ya está instalado.`,
      stillMissing: [],
      output: "",
    });
  }

  try {
    const output = await runInstall(module);
    const stillMissing = await missingFor(module);
    return c.json({
      ok: true,
      message: stillMissing.length
        ? `Instalación terminada, pero aún faltan: ${stillMissing.join(", ")}.`
        : `${moduleTitles[module] ?? module} instalado.`,
      stillMissing,
      output,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return c.json({ error: message }, 500);
  }
}
