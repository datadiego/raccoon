import type { Context } from "hono";
import { clearScans, deleteScan, getReport, getScanGroups } from "../models/db";
import { cancelAllRuns, cancelRun } from "../models/runner";

export function list(c: Context) {
  return c.json({ scans: getScanGroups() });
}

export function show(c: Context) {
  const id = c.req.param("id")?.trim();
  const { report, scans } = id ? getReport(id) : { report: null, scans: [] };
  if (!report) {
    return c.json({ error: "No se encontró ese informe." }, 404);
  }
  return c.json({ report, scans });
}

export function remove(c: Context) {
  const id = c.req.param("id")?.trim();
  if (!id) {
    return c.json({ error: "Identificador de escaneo no válido." }, 400);
  }
  if (!deleteScan(id)) {
    return c.json({ error: "No se encontró ese escaneo." }, 404);
  }
  cancelRun(id);
  return c.json({ ok: true });
}

export function clear(c: Context) {
  cancelAllRuns();
  return c.json({ ok: true, count: clearScans() });
}
