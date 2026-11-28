import { Database } from "bun:sqlite";

const dataDir = `${import.meta.dir}/../data`;
export const databasePath = `${dataDir}/raccoon.sqlite`;
const schemaPath = `${import.meta.dir}/schema.sql`;

/** Crea la base si no existe, aplica el esquema y garantiza el usuario inicial. */
export async function initializeDatabase(): Promise<void> {
  Bun.spawnSync({ cmd: ["mkdir", "-p", dataDir], stdout: "ignore", stderr: "ignore" });

  const schema = await Bun.file(schemaPath).text();
  const db = new Database(databasePath);
  try {
    db.exec(schema);
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get("raccoon");
    if (!existing) {
      const passwordHash = await Bun.password.hash("raccoon");
      db.prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)").run(
        "raccoon",
        passwordHash
      );
    }
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  await initializeDatabase();
}
