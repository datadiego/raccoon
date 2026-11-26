import { Database } from "bun:sqlite";
import { databasePath, initializeDatabase } from "../../db/init";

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
