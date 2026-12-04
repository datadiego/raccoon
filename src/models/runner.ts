import { completeRun, createRun, markRunModule, saveScan } from "./db";
import { moduleTarget, scanModules, type ModuleOptions } from "./scan";

const active = new Set<string>();
const cancelled = new Set<string>();

/** Marca un lanzamiento para que no siga guardando resultados tras borrarlo. */
export function cancelRun(id: string): void {
  cancelled.add(id);
}

export function cancelAllRuns(): void {
  for (const id of active) cancelled.add(id);
}

/**
 * Crea el informe y lanza los módulos sin bloquear la petición. El estado queda en
 * `scan_runs` para que /resultados pueda mostrarlo como «En curso» mientras avanza.
 */
export function startScan(
  id: string,
  target: string,
  modules: string[],
  options: Record<string, ModuleOptions> = {}
): void {
  createRun(id, target, modules);
  active.add(id);
  cancelled.delete(id);
  void execute(modules);

  async function execute(selected: string[]): Promise<void> {
    const startedAt = performance.now();
    const errors: string[] = [];

    try {
      for (const module of selected) {
        if (cancelled.has(id)) return;
        const definition = scanModules[module];
        if (!definition) continue;
        markRunModule(id, module);
        const moduleStarted = performance.now();

        // Un módulo que falla se anota y se guarda, pero no impide continuar la cola.
        try {
          // El informe conserva el target original (host o URL); cada módulo
          // recibe el formato que entiende su herramienta.
          const output = await definition.run(moduleTarget(module, target), id, options[module]);
          if (cancelled.has(id)) return;
          const findings = Array.isArray(output) ? output : output.results;
          const extra = Array.isArray(output) ? undefined : output.extra;
          saveScan(
            target,
            module,
            definition.resultType,
            findings,
            id,
            Math.round(performance.now() - moduleStarted),
            "",
            extra
          );
        } catch (error) {
          if (cancelled.has(id)) return;
          const message = error instanceof Error ? error.message : String(error);
          errors.push(`${module}: ${message}`);
          saveScan(
            target,
            module,
            definition.resultType,
            [],
            id,
            Math.round(performance.now() - moduleStarted),
            message
          );
        }
      }

      if (!cancelled.has(id)) {
        completeRun(
          id,
          errors.length ? "error" : "done",
          Math.round(performance.now() - startedAt),
          errors.join("\n")
        );
      }
    } catch (error) {
      if (cancelled.has(id)) return;
      const message = error instanceof Error ? error.message : String(error);
      completeRun(id, "error", Math.round(performance.now() - startedAt), message);
    } finally {
      active.delete(id);
      cancelled.delete(id);
    }
  }
}
