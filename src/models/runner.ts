import { completeRun, createRun, markRunModule, saveScan } from "./db";
import { scanModules } from "./scan";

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
export function startScan(id: string, target: string, modules: string[]): void {
  createRun(id, target, modules);
  active.add(id);
  cancelled.delete(id);
  void execute(modules);

  async function execute(selected: string[]): Promise<void> {
    const startedAt = performance.now();
    try {
      for (const module of selected) {
        if (cancelled.has(id)) return;
        const definition = scanModules[module];
        if (!definition) continue;
        markRunModule(id, module);
        const moduleStarted = performance.now();
        const findings = await definition.run(target);
        if (cancelled.has(id)) return;
        const durationMs = Math.round(performance.now() - moduleStarted);
        saveScan(target, module, definition.resultType, findings, id, durationMs);
      }
      if (!cancelled.has(id)) {
        completeRun(id, "done", Math.round(performance.now() - startedAt));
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
