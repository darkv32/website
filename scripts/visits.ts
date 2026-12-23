/* Which crawlers and agents read the site, by what they call themselves:  bun run visits [days]

   [days] is how far back to look, from 1 to 90 (default 7). It only reads.
   Bun reads TURSO_DATABASE_URL and TURSO_AUTH_TOKEN from .env.local, so there is no login and nothing on the web to protect. */

import { createClient, type Client } from '@libsql/client';

const when = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Singapore', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

/** User-Agents come from strangers, so nothing that could drive the terminal (escape codes, for one) is printed. */
const safe = (v: unknown) => String(v ?? '').replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, ' ');

const KINDS: Array<[string, string]> = [
  ['ai-assistant', 'AI assistants (fetching a page because someone asked)'],
  ['ai-search', 'AI search indexers'],
  ['ai-training', 'AI training crawlers'],
  ['search', 'Search engines (for comparison)'],
  ['automation', 'Scripts and headless browsers (could be anyone)'],
];

function connect(): Client {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url || (!url.startsWith('file:') && !authToken)) {
    console.error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are not set. Put them in .env.local and run this from the project folder.');
    process.exit(1);
  }
  return createClient({ url, authToken: authToken || undefined });
}

async function main() {
  const arg = process.argv[2];
  if (arg !== undefined && !/^\d+$/.test(arg)) {
    console.error('Usage: bun run visits [days]   (1 to 90, default 7)');
    process.exit(1);
  }
  const days = Math.min(Math.max(Number(arg ?? 7), 1), 90);
  const span = `last ${days} day${days === 1 ? '' : 's'}`;
  const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const c = connect();
  const rows = (await c.execute({ sql: 'SELECT day, agent, kind, path, hits, last_seen, user_agent FROM agent_visits WHERE day >= ?', args: [since] })).rows;
  if (!rows.length) return console.log(`\nNo crawlers or agents identified themselves in the ${span}.\nOnly visitors that say who they are show up here. One driving an ordinary browser looks like a person.\n`);

  console.log(`\nVisits by self-identified crawlers and agents, ${span} (UTC)\n`);
  for (const [kind, title] of KINDS) {
    const mine = rows.filter((r) => r.kind === kind);
    if (!mine.length) continue;
    const total = mine.reduce((n, r) => n + Number(r.hits), 0);
    console.log(`${title}: ${total}`);
    const byAgent = new Map<string, { hits: number; last: number; pages: Map<string, number> }>();
    for (const r of mine) {
      const a = byAgent.get(String(r.agent)) ?? { hits: 0, last: 0, pages: new Map() };
      a.hits += Number(r.hits);
      a.last = Math.max(a.last, Number(r.last_seen));
      a.pages.set(String(r.path), (a.pages.get(String(r.path)) ?? 0) + Number(r.hits));
      byAgent.set(String(r.agent), a);
    }
    for (const [name, a] of [...byAgent].sort((x, y) => y[1].hits - x[1].hits)) {
      const top = [...a.pages].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([p, n]) => `${safe(p)} x${n}`).join(', ');
      console.log(`  ${safe(name).padEnd(22)} ${String(a.hits).padStart(5)}   last ${when.format(new Date(a.last))} SGT   ${top}`);
    }
    console.log('');
  }
}

main().then(
  () => process.exit(0),
  (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(/no such table/i.test(msg) ? 'There is no visit log yet. The site creates it the first time a crawler comes by.' : `Failed: ${msg}`);
    process.exit(1);
  },
);
