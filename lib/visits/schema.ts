import type { Client } from '@libsql/client';

/* The visit log's table, as a statement that is safe to run again (db/schema.sql is the readable copy).
   Crawlers and agents that read the site and said who they were, counted per day, per agent and per page. No addresses. */
const SCHEMA = `CREATE TABLE IF NOT EXISTS agent_visits (
    day        TEXT NOT NULL,
    agent      TEXT NOT NULL,
    kind       TEXT NOT NULL,
    path       TEXT NOT NULL,
    hits       INTEGER NOT NULL,
    last_seen  INTEGER NOT NULL,
    user_agent TEXT,
    PRIMARY KEY (day, agent, path)
  )`;

/** Creates the table if it is missing. */
export async function migrate(client: Client): Promise<void> {
  await client.execute(SCHEMA);
}

/** True for the error a database gives when the table is not there yet. */
export const isMissingSchema = (err: unknown) => /no such table/i.test(String((err as { message?: unknown } | null)?.message ?? err));
