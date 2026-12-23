import 'server-only';
import { createClient, type Client } from '@libsql/client';
import { token, url } from './env';
import { isMissingSchema, migrate } from './schema';

/* The site's only door to the database, which holds the visit log. The site only ever writes to it; scripts/visits.ts reads it back. */

/* One client per server instance. It lives on globalThis so a dev reload does not open a second connection.
   The table is not checked on every cold start, which would add round trips to the first request of each instance. If a query finds it missing (a fresh database), it is created once and the query runs again. */
const g = globalThis as typeof globalThis & { __visitsClient?: Client; __visitsMigrated?: Promise<void> };

const client = (): Client => (g.__visitsClient ??= createClient({ url: url(), authToken: token() || undefined }));

async function db<T>(work: (c: Client) => Promise<T>): Promise<T> {
  const c = client();
  try {
    return await work(c);
  } catch (err) {
    if (!isMissingSchema(err)) throw err;
    g.__visitsMigrated ??= migrate(c).catch((e) => {
      g.__visitsMigrated = undefined; // try again on the next request instead of failing for good
      throw e;
    });
    await g.__visitsMigrated;
    return work(c);
  }
}

export interface Visit {
  day: string;
  agent: string;
  kind: string;
  path: string;
  userAgent: string;
}

/** Adds one visit to that day's count for the agent and page. The first visit of the day creates the row. */
export async function recordVisit(v: Visit): Promise<void> {
  await db((c) =>
    c.execute({
      sql: `INSERT INTO agent_visits (day, agent, kind, path, hits, last_seen, user_agent) VALUES (?, ?, ?, ?, 1, ?, ?)
            ON CONFLICT (day, agent, path) DO UPDATE SET hits = hits + 1, last_seen = excluded.last_seen, user_agent = excluded.user_agent`,
      args: [v.day, v.agent, v.kind, v.path, Date.now(), v.userAgent.slice(0, 200)],
    }),
  );
}
