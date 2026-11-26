import { Database } from "bun:sqlite";

const dataDir = `${import.meta.dir}/../data`;
export const databasePath = `${dataDir}/raccoon.sqlite`;
const schemaPath = `${import.meta.dir}/schema.sql`;

/** Crea la base desde schema.sql solo cuando todavía no existe. */
export async function initializeDatabase(): Promise<void> {
  if (Bun.file(databasePath).size > 0) return;

  Bun.spawnSync({ cmd: ["mkdir", "-p", dataDir], stdout: "ignore", stderr: "ignore" });

  const schema = await Bun.file(schemaPath).text();
  const db = new Database(databasePath);
  try {
    db.exec(schema);
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  await initializeDatabase();
}
