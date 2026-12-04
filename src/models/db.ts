import { Database } from "bun:sqlite";
import { databasePath, initializeDatabase } from "../../db/init";
import { classifyResult, type ResultType } from "./classify";

await initializeDatabase();

const db = new Database(databasePath);

export type Resolver = {
  id: number;
  address: string;
  source_url: string;
  validated_at: string;
};

const upsertResolver = db.prepare(`
  INSERT INTO resolvers (address, source_url, validated_at)
  VALUES (?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(address) DO UPDATE SET
    source_url = excluded.source_url,
    validated_at = CURRENT_TIMESTAMP
`);

const selectResolvers = db.prepare(
  "SELECT id, address, source_url, validated_at FROM resolvers ORDER BY id"
);

const deleteResolvers = db.prepare("DELETE FROM resolvers");
const deleteResolversBySource = db.prepare("DELETE FROM resolvers WHERE source_url = ?");
const countResolvers = db.prepare("SELECT COUNT(*) AS count FROM resolvers");
const deleteResolverSources = db.prepare("DELETE FROM resolver_sources");
const upsertResolverSource = db.prepare(`
  INSERT INTO resolver_sources (source_url, total, validated_at)
  VALUES (?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(source_url) DO UPDATE SET
    total = excluded.total,
    validated_at = CURRENT_TIMESTAMP
`);
const sumResolverTotal = db.prepare(
  "SELECT COALESCE(SUM(total), 0) AS total FROM resolver_sources"
);
const selectLastResolverValidation = db.prepare(`
  SELECT MAX(validated_at) AS last FROM (
    SELECT validated_at FROM resolver_sources
    UNION ALL
    SELECT validated_at FROM resolvers
  )
`);
const RESOLVER_STALE_MS = 24 * 60 * 60 * 1000;

export type ResolverStats = {
  valid: number;
  total: number;
  lastValidated: string | null;
  stale: boolean;
};

/** CURRENT_TIMESTAMP de SQLite es UTC sin zona; devolverlo en ISO con Z. */
function sqliteTimestampToIso(value: string | null): string | null {
  if (!value) return null;
  const ms = Date.parse(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Guarda los válidos de una fuente y el total de IPs que contenía su lista. */
export function saveResolvers(
  addresses: string[],
  sourceUrl: string,
  total = addresses.length
): number {
  const transaction = db.transaction(() => {
    // Cada validación reemplaza los válidos de esa fuente, sin tocar otras listas.
    deleteResolversBySource.run(sourceUrl);
    for (const address of addresses) {
      upsertResolver.run(address, sourceUrl);
    }
    upsertResolverSource.run(sourceUrl, total);
  });
  transaction();
  return addresses.length;
}

export function getResolvers(): Resolver[] {
  return selectResolvers.all() as Resolver[];
}

/** Válidos guardados, total de IPs y antigüedad de la última validación. */
export function getResolverStats(): ResolverStats {
  const valid = (countResolvers.get() as { count: number }).count;
  const total = (sumResolverTotal.get() as { total: number }).total;
  const last = (selectLastResolverValidation.get() as { last: string | null }).last;
  const lastValidated = sqliteTimestampToIso(last);
  const stale = lastValidated
    ? Date.now() - Date.parse(lastValidated) > RESOLVER_STALE_MS
    : false;
  return { valid, total, lastValidated, stale };
}

export function clearResolvers(): void {
  db.transaction(() => {
    deleteResolvers.run();
    deleteResolverSources.run();
  })();
}

export type User = {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
};

export type SessionUser = {
  token: string;
  user_id: number;
  username: string;
  created_at: string;
  expires_at: string;
};

const selectUserByUsername = db.prepare(
  "SELECT id, username, password_hash, created_at FROM users WHERE username = ?"
);
const insertSessionRow = db.prepare(
  "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+7 days'))"
);
const selectSessionUser = db.prepare(`
  SELECT s.token, s.user_id, u.username, s.created_at, s.expires_at
  FROM sessions s JOIN users u ON u.id = s.user_id
  WHERE s.token = ? AND s.expires_at > CURRENT_TIMESTAMP
`);
const deleteSessionRow = db.prepare("DELETE FROM sessions WHERE token = ?");
const updateUserPasswordHash = db.prepare("UPDATE users SET password_hash = ? WHERE id = ?");
const deleteExpiredSessions = db.prepare(
  "DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP"
);

/** Busca un usuario por nombre para verificar su contraseña. */
export function getUserByUsername(username: string): User | null {
  return (selectUserByUsername.get(username) as User | undefined) ?? null;
}

/** Crea una sesión de siete días y descarta las caducadas. */
export function createSession(userId: number, token: string): void {
  deleteExpiredSessions.run();
  insertSessionRow.run(token, userId);
}

/** Devuelve el usuario de una sesión vigente, o null si no existe o caducó. */
export function getSessionUser(token: string): SessionUser | null {
  return (selectSessionUser.get(token) as SessionUser | undefined) ?? null;
}

export function deleteSession(token: string): void {
  deleteSessionRow.run(token);
}

/** Guarda el nuevo hash del usuario; la sesión actual sigue válida. */
export function updateUserPassword(userId: number, passwordHash: string): void {
  updateUserPasswordHash.run(passwordHash, userId);
}

const selectSubdomains = db.prepare(`
  SELECT DISTINCT r.value
  FROM scan_results r
  JOIN scans s ON s.id = r.scan_id
  WHERE s.target = ? AND r.type = 'subdomain'
  ORDER BY r.value
`);

/** Subdominios ya guardados para un objetivo, usados como semilla de permutaciones. */
export function getSubdomains(target: string): string[] {
  return (selectSubdomains.all(target) as { value: string }[]).map((row) => row.value);
}

const selectHostsByGroup = db.prepare(`
  SELECT DISTINCT r.value
  FROM scan_results r
  JOIN scans s ON s.id = r.scan_id
  WHERE s.scan_group_id = ? AND r.type IN ('domain', 'subdomain')
  ORDER BY r.value
`);

/** Dominios y subdominios hallados en un lanzamiento, para capturar con gowitness. */
export function getHostsByGroup(groupId: string): string[] {
  return (selectHostsByGroup.all(groupId) as { value: string }[]).map((row) => row.value);
}

const selectResultsByGroupType = db.prepare(`
  SELECT DISTINCT r.value
  FROM scan_results r
  JOIN scans s ON s.id = r.scan_id
  WHERE s.scan_group_id = ? AND r.type = ?
  ORDER BY r.value
`);

/** Resultados de un tipo ya guardados en el mismo lanzamiento. */
export function getResultsByGroupType(groupId: string, type: ResultType): string[] {
  return (selectResultsByGroupType.all(groupId, type) as { value: string }[]).map(
    (row) => row.value
  );
}

export type { ResultType } from "./classify";
export type GroupedResults = Record<ResultType, string[]>;
export type RunStatus = "running" | "done" | "error";

/** Estado de un lanzamiento en segundo plano, creado antes de que acabe el primer módulo. */
export type ScanRun = {
  id: string;
  target: string;
  modules: string[];
  status: RunStatus;
  current_module: string;
  error: string;
  duration_ms: number;
  created_at: string;
  finished_at: string | null;
};

export type Scan = {
  id: number;
  target: string;
  module: string;
  module_type: ResultType | "";
  scan_group_id: string;
  duration_ms: number;
  error: string;
  created_at: string;
  results: GroupedResults;
};

/** Módulos que aportaron cada resultado, indexados por tipo y valor. */
export type ResultSources = Record<ResultType, Record<string, string[]>>;

/** Resumen ligero de lo que aportó un módulo, sin los valores completos. */
export type ModuleSummary = {
  module: string;
  status: "pending" | "running" | "done" | "error";
  counts: Partial<Record<ResultType, number>>;
  total: number;
  error: string;
  duration_ms: number;
};

/** Un escaneo completo: todos los módulos lanzados juntos con su informe total. */
export type ScanGroup = {
  id: string;
  target: string;
  created_at: string;
  duration_ms: number;
  status: RunStatus;
  current_module: string;
  error: string;
  modules: string[];
  module_summary: ModuleSummary[];
  results: GroupedResults;
  sources: ResultSources;
};

function emptyGroupedResults(): GroupedResults {
  return {
    domain: [], subdomain: [], url: [], reversewhois: [], ripe: [], screenshot: [],
    nmap: [], firebase: [], ip: [], asn: [], iprange: [], whois: [],
  };
}

function emptyResultSources(): ResultSources {
  return {
    domain: {}, subdomain: {}, url: {}, reversewhois: {}, ripe: {}, screenshot: {},
    nmap: {}, firebase: {}, ip: {}, asn: {}, iprange: {}, whois: {},
  };
}

function moduleSummaries(modules: string[]): Map<string, ModuleSummary> {
  return new Map(modules.map((module) => [module, {
    module,
    status: "pending",
    counts: {},
    total: 0,
    error: "",
    duration_ms: 0,
  }]));
}

type ScanRow = Omit<Scan, "results">;
type RunRow = Omit<ScanRun, "modules"> & { modules: string };

type ResultRow = { type: ResultType; value: string };

const scanColumns = db.prepare("PRAGMA table_info(scans)").all() as { name: string }[];
if (!scanColumns.some((column) => column.name === "module_type")) {
  db.exec("ALTER TABLE scans ADD COLUMN module_type TEXT NOT NULL DEFAULT ''");
  db.exec(`
    UPDATE scans SET module_type = CASE module
      WHEN 'shuffledns' THEN 'subdomain'
      WHEN 'analyticsrelationships' THEN 'domain'
      ELSE ''
    END
  `);
}
if (!scanColumns.some((column) => column.name === "scan_group_id")) {
  db.exec("ALTER TABLE scans ADD COLUMN scan_group_id TEXT NOT NULL DEFAULT ''");
  // Los escaneos anteriores no tenían grupo: cada uno sigue siendo un informe independiente.
  db.exec("UPDATE scans SET scan_group_id = 'legacy-' || id WHERE scan_group_id = ''");
}
if (!scanColumns.some((column) => column.name === "duration_ms")) {
  // Los informes antiguos no midieron su duración: queda a 0 y se muestra como desconocida.
  db.exec("ALTER TABLE scans ADD COLUMN duration_ms INTEGER NOT NULL DEFAULT 0");
}
if (!scanColumns.some((column) => column.name === "error")) {
  // Los módulos fallidos se anotan en su propia fila sin borrar los hallazgos del grupo.
  db.exec("ALTER TABLE scans ADD COLUMN error TEXT NOT NULL DEFAULT ''");
}

const insertScan = db.prepare(
  "INSERT INTO scans (target, module, module_type, scan_group_id, duration_ms, error, results) VALUES (?, ?, ?, ?, ?, ?, '[]')"
);
const insertScanResult = db.prepare(
  "INSERT OR IGNORE INTO scan_results (scan_id, type, value) VALUES (?, ?, ?)"
);
const selectScans = db.prepare(
  "SELECT id, target, module, module_type, scan_group_id, duration_ms, error, created_at FROM scans ORDER BY id DESC"
);
const selectScansAsc = db.prepare(
  "SELECT id, target, module, module_type, scan_group_id, duration_ms, error, created_at FROM scans ORDER BY id ASC"
);
const selectScan = db.prepare(
  "SELECT id, target, module, module_type, scan_group_id, duration_ms, error, created_at FROM scans WHERE id = ?"
);
const selectResults = db.prepare(
  "SELECT type, value FROM scan_results WHERE scan_id = ? ORDER BY id"
);
const selectAllResults = db.prepare(
  "SELECT scan_id, type, value FROM scan_results ORDER BY scan_id ASC, id ASC"
);
const deleteScanResults = db.prepare("DELETE FROM scan_results WHERE scan_id = ?");
const deleteScanRow = db.prepare("DELETE FROM scans WHERE id = ?");
const selectScanIdsByGroup = db.prepare("SELECT id FROM scans WHERE scan_group_id = ?");
const deleteAllScanResults = db.prepare("DELETE FROM scan_results");
const deleteAllScanRows = db.prepare("DELETE FROM scans");

const selectRuns = db.prepare(
  "SELECT id, target, modules, status, current_module, error, duration_ms, created_at, finished_at FROM scan_runs ORDER BY rowid ASC"
);
const selectRun = db.prepare(
  "SELECT id, target, modules, status, current_module, error, duration_ms, created_at, finished_at FROM scan_runs WHERE id = ?"
);
const selectScansByGroup = db.prepare(
  "SELECT id, target, module, module_type, scan_group_id, duration_ms, error, created_at FROM scans WHERE scan_group_id = ? ORDER BY id ASC"
);
const insertRun = db.prepare(
  "INSERT INTO scan_runs (id, target, modules) VALUES (?, ?, ?)"
);
const setRunCurrent = db.prepare("UPDATE scan_runs SET current_module = ? WHERE id = ?");
const finishRunRow = db.prepare(`
  UPDATE scan_runs
  SET status = ?, current_module = '', error = ?, duration_ms = ?, finished_at = CURRENT_TIMESTAMP
  WHERE id = ?
`);
const deleteRunRow = db.prepare("DELETE FROM scan_runs WHERE id = ?");
const deleteAllRunRows = db.prepare("DELETE FROM scan_runs");

function groupedResults(scanId: number): GroupedResults {
  const rows = selectResults.all(scanId) as ResultRow[];
  const grouped: GroupedResults = {
    domain: [], subdomain: [], url: [], reversewhois: [], ripe: [], screenshot: [], nmap: [], firebase: [], ip: [], asn: [], iprange: [], whois: [],
  };
  for (const row of rows) {
    // Enlaces guardados antes de tener sección propia se reubican aquí.
    const type = row.type === "url" && row.value.startsWith("https://viewdns.info/reversewhois/?q=")
      ? "reversewhois"
      : row.type === "url" && row.value.startsWith("https://apps.db.ripe.net/db-web-ui/query?")
        ? "ripe"
        : row.type;
    grouped[type].push(row.value);
  }
  return grouped;
}

/** Agrupa de una sola consulta los resultados de todos los escaneos. */
function groupedResultsByScan(): Map<number, GroupedResults> {
  const rows = selectAllResults.all() as (ResultRow & { scan_id: number })[];
  const byScan = new Map<number, GroupedResults>();
  for (const row of rows) {
    let grouped = byScan.get(row.scan_id);
    if (!grouped) {
      grouped = {
        domain: [], subdomain: [], url: [], reversewhois: [], ripe: [], screenshot: [], nmap: [], firebase: [], ip: [], asn: [], iprange: [], whois: [],
      };
      byScan.set(row.scan_id, grouped);
    }
    // Enlaces guardados antes de tener sección propia se reubican aquí.
    const type = row.type === "url" && row.value.startsWith("https://viewdns.info/reversewhois/?q=")
      ? "reversewhois"
      : row.type === "url" && row.value.startsWith("https://apps.db.ripe.net/db-web-ui/query?")
        ? "ripe"
        : row.type;
    grouped[type].push(row.value);
  }
  return byScan;
}

function toScan(row: ScanRow): Scan {
  return { ...row, results: groupedResults(row.id) };
}

function toRun(row: RunRow): ScanRun {
  return { ...row, modules: JSON.parse(row.modules) as string[] };
}

/** Crea el informe antes de ejecutar nada para que aparezca como «En curso». */
export function createRun(id: string, target: string, modules: string[]): ScanRun {
  insertRun.run(id, target, JSON.stringify(modules));
  return getRun(id)!;
}

export function getRun(id: string): ScanRun | null {
  const row = selectRun.get(id) as RunRow | undefined;
  return row ? toRun(row) : null;
}

export function markRunModule(id: string, module: string): void {
  setRunCurrent.run(module, id);
}

export function completeRun(
  id: string,
  status: "done" | "error",
  durationMs: number,
  error = ""
): void {
  finishRunRow.run(status, error, durationMs, id);
}

export function getScansByGroup(id: string): Scan[] {
  return (selectScansByGroup.all(id) as ScanRow[]).map(toScan);
}

export function saveScan(
  target: string,
  module: string,
  moduleType: ResultType,
  results: string[],
  groupId?: string,
  durationMs = 0,
  error = "",
  extra?: Partial<Record<ResultType, string[]>>
): Scan {
  const group = groupId?.trim() || `scan-${crypto.randomUUID()}`;
  const id = Number(
    insertScan.run(target, module, moduleType, group, durationMs, error).lastInsertRowid
  );

  const storeResults = db.transaction(() => {
    for (const value of results) {
      const trimmed = value.trim();
      const fixedType = moduleType === "reversewhois" || moduleType === "ripe"
        || moduleType === "screenshot" || moduleType === "nmap" || moduleType === "firebase"
        || moduleType === "ip" || moduleType === "asn" || moduleType === "iprange"
        || moduleType === "whois"
        ? moduleType
        : null;
      const type = fixedType ?? classifyResult(trimmed, target);
      const finding = type === "domain" || type === "subdomain"
        ? trimmed.toLowerCase()
        : trimmed;
      insertScanResult.run(id, type, finding);
    }
    for (const [type, values] of Object.entries(extra ?? {}) as [ResultType, string[]][]) {
      for (const value of values ?? []) {
        const trimmed = value.trim();
        if (trimmed) insertScanResult.run(id, type, trimmed);
      }
    }
  });
  storeResults();

  return toScan(selectScan.get(id) as ScanRow);
}

export function getScans(): Scan[] {
  return (selectScans.all() as ScanRow[]).map(toScan);
}

/** Agrupa los módulos de cada lanzamiento en un único informe con resultados únicos. */
export function getScanGroups(): ScanGroup[] {
  const groups = new Map<string, ScanGroup>();
  const fromRun = new Set<string>();
  const seen = new Map<string, Record<ResultType, Set<string>>>();
  const summaries = new Map<string, Map<string, ModuleSummary>>();

  // Los lanzamientos en curso ya tienen fila propia, aunque no haya terminado ningún módulo.
  for (const run of selectRuns.all() as RunRow[]) {
    const data = toRun(run);
    groups.set(data.id, {
      id: data.id,
      target: data.target,
      created_at: data.created_at,
      duration_ms: data.duration_ms,
      status: data.status,
      current_module: data.current_module,
      error: data.error,
      modules: [...data.modules],
      module_summary: [],
      results: {
        domain: [], subdomain: [], url: [], reversewhois: [], ripe: [], screenshot: [], nmap: [], firebase: [], ip: [], asn: [], iprange: [], whois: [],
      },
      sources: emptyResultSources(),
    });
    summaries.set(data.id, moduleSummaries(data.modules));
    fromRun.add(data.id);
  }

  const resultsByScan = groupedResultsByScan();
  for (const row of selectScansAsc.all() as ScanRow[]) {
    const id = row.scan_group_id || String(row.id);
    let group = groups.get(id);
    if (!group) {
      group = {
        id,
        target: row.target,
        created_at: row.created_at,
        duration_ms: 0,
        status: "done",
        current_module: "",
        error: "",
        modules: [],
        module_summary: [],
        results: {
          domain: [], subdomain: [], url: [], reversewhois: [], ripe: [], screenshot: [], nmap: [], firebase: [], ip: [], asn: [], iprange: [], whois: [],
        },
        sources: emptyResultSources(),
      };
      groups.set(id, group);
    }

    let moduleMap = summaries.get(id);
    if (!moduleMap) {
      moduleMap = new Map();
      summaries.set(id, moduleMap);
    }
    let summary = moduleMap.get(row.module);
    if (!summary) {
      summary = {
        module: row.module,
        status: "done",
        counts: {},
        total: 0,
        error: "",
        duration_ms: 0,
      };
      moduleMap.set(row.module, summary);
    }
    summary.duration_ms = row.duration_ms || 0;
    if (row.error) {
      summary.status = "error";
      summary.error = row.error;
    } else if (summary.status === "pending" || summary.status === "running") {
      summary.status = "done";
    }

    if (!fromRun.has(id)) group.duration_ms += row.duration_ms || 0;
    if (!group.modules.includes(row.module)) group.modules.push(row.module);
    if (row.error) {
      if (!group.error.includes(row.error)) {
        const detail = row.error.startsWith(row.module + ":")
          ? row.error
          : `${row.module}: ${row.error}`;
        group.error = group.error ? `${group.error}\n${detail}` : detail;
      }
      if (group.status === "done") group.status = "error";
    }

    let types = seen.get(id);
    if (!types) {
      types = {
        domain: new Set<string>(),
        subdomain: new Set<string>(),
        url: new Set<string>(),
        reversewhois: new Set<string>(),
        ripe: new Set<string>(),
        screenshot: new Set<string>(),
        nmap: new Set<string>(),
        firebase: new Set<string>(),
        ip: new Set<string>(),
        asn: new Set<string>(),
        iprange: new Set<string>(),
        whois: new Set<string>(),
      };
      seen.set(id, types);
    }
    const results = resultsByScan.get(row.id) ?? emptyGroupedResults();
    for (const type of ["domain", "subdomain", "url", "reversewhois", "ripe", "screenshot", "nmap", "firebase", "ip", "asn", "iprange", "whois"] as ResultType[]) {
      const values = results[type];
      summary.counts[type] = values.length;
      summary.total += values.length;
      for (const value of values) {
        const modules = group.sources[type][value] ?? (group.sources[type][value] = []);
        if (!modules.includes(row.module)) modules.push(row.module);
        if (types[type].has(value)) continue;
        types[type].add(value);
        group.results[type].push(value);
      }
    }
  }

  for (const [id, group] of groups) {
    const moduleMap = summaries.get(id);
    if (!moduleMap) {
      group.module_summary = [];
      continue;
    }

    // Módulos que aún no tienen fila en scans: reflejan el estado del lanzamiento.
    for (const [module, summary] of moduleMap) {
      if (summary.total > 0 || summary.status === "error" || summary.status === "done") continue;
      summary.status = group.status === "running" && group.current_module === module
        ? "running"
        : "pending";
    }

    group.module_summary = group.modules
      .map((module) => moduleMap.get(module))
      .filter((summary): summary is ModuleSummary => Boolean(summary));
  }

  return [...groups.values()].reverse();
}

/** Informe completo y resultados de cada herramienta, en orden de ejecución. */
export function getReport(id: string): { report: ScanGroup | null; scans: Scan[] } {
  const groups = getScanGroups();
  const report =
    groups.find((group) => group.id === id) ??
    (/^\d+$/.test(id) ? groups.find((group) => group.id === `legacy-${id}`) ?? null : null);
  return { report, scans: report ? getScansByGroup(report.id) : [] };
}

/** Borra un informe (por id de grupo) o un escaneo antiguo (por id numérico). */
export function deleteScan(id: string | number): boolean {
  return db.transaction(() => {
    const key = String(id);
    const ids = /^\d+$/.test(key)
      ? [Number(key)]
      : (selectScanIdsByGroup.all(key) as { id: number }[]).map((row) => row.id);
    if (ids.length === 0) return false;

    for (const scanId of ids) deleteScanResults.run(scanId);
    for (const scanId of ids) deleteScanRow.run(scanId);
    if (!/^\d+$/.test(key)) deleteRunRow.run(key);
    return true;
  })();
}

/** Borra todos los escaneos y sus hallazgos. Devuelve cuántos escaneos se borraron. */
export function clearScans(): number {
  return db.transaction(() => {
    const count = deleteAllScanRows.run().changes;
    deleteAllScanResults.run();
    deleteAllRunRows.run();
    return count;
  })();
}

// Pasa los resultados antiguos guardados como JSON a la tabla clasificada.
const legacyRows = db.prepare(
  "SELECT id, target, results FROM scans WHERE results <> '[]'"
).all() as { id: number; target: string; results: string }[];

const migrateLegacy = db.transaction(() => {
  for (const row of legacyRows) {
    let values: unknown;
    try {
      values = JSON.parse(row.results);
    } catch {
      continue;
    }
    if (!Array.isArray(values)) continue;
    for (const value of values) {
      if (typeof value !== "string") continue;
      const finding = value.trim().toLowerCase();
      insertScanResult.run(row.id, classifyResult(finding, row.target), finding);
    }
  }
});
migrateLegacy();
