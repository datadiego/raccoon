import { Database } from "bun:sqlite";
import { databasePath, initializeDatabase } from "../../db/init";
import { classifyResult } from "./classify";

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

export function saveResolvers(addresses: string[], sourceUrl: string): number {
  const transaction = db.transaction(() => {
    for (const address of addresses) {
      upsertResolver.run(address, sourceUrl);
    }
  });
  transaction();
  return addresses.length;
}

export function getResolvers(): Resolver[] {
  return selectResolvers.all() as Resolver[];
}

export function clearResolvers(): void {
  deleteResolvers.run();
}

export type ResultType = "domain" | "subdomain";
export type GroupedResults = Record<ResultType, string[]>;

export type Scan = {
  id: number;
  target: string;
  module: string;
  module_type: ResultType | "";
  created_at: string;
  results: GroupedResults;
};

type ScanRow = Omit<Scan, "results">;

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

const insertScan = db.prepare(
  "INSERT INTO scans (target, module, module_type, results) VALUES (?, ?, ?, '[]')"
);
const insertScanResult = db.prepare(
  "INSERT OR IGNORE INTO scan_results (scan_id, type, value) VALUES (?, ?, ?)"
);
const selectScans = db.prepare(
  "SELECT id, target, module, module_type, created_at FROM scans ORDER BY id DESC"
);
const selectScan = db.prepare(
  "SELECT id, target, module, module_type, created_at FROM scans WHERE id = ?"
);
const selectResults = db.prepare(
  "SELECT type, value FROM scan_results WHERE scan_id = ? ORDER BY id"
);

function groupedResults(scanId: number): GroupedResults {
  const rows = selectResults.all(scanId) as ResultRow[];
  const grouped: GroupedResults = { domain: [], subdomain: [] };
  for (const row of rows) grouped[row.type].push(row.value);
  return grouped;
}

function toScan(row: ScanRow): Scan {
  return { ...row, results: groupedResults(row.id) };
}

export function saveScan(
  target: string,
  module: string,
  moduleType: ResultType,
  results: string[]
): Scan {
  const id = Number(insertScan.run(target, module, moduleType).lastInsertRowid);

  const storeResults = db.transaction(() => {
    for (const value of results) {
      const finding = value.trim().toLowerCase();
      insertScanResult.run(id, classifyResult(finding, target), finding);
    }
  });
  storeResults();

  return toScan(selectScan.get(id) as ScanRow);
}

export function getScans(): Scan[] {
  return (selectScans.all() as ScanRow[]).map(toScan);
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
