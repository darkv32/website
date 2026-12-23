-- The visit log's table. The site creates it itself the first time it records a visit (lib/visits/db.ts),
-- so running this is optional. It is here as a readable reference, and for setting a database up by hand.

-- Crawlers and agents that read the site and said who they were (by User-Agent), counted per day, agent and page.
-- No addresses are kept. Only the site's real pages get a row of their own; anything else counts under '(other)'.
CREATE TABLE IF NOT EXISTS agent_visits (
  day        TEXT NOT NULL,                                    -- UTC date, YYYY-MM-DD
  agent      TEXT NOT NULL,
  kind       TEXT NOT NULL,                                    -- ai-assistant, ai-search, ai-training, search or automation
  path       TEXT NOT NULL,
  hits       INTEGER NOT NULL,
  last_seen  INTEGER NOT NULL,
  user_agent TEXT,
  PRIMARY KEY (day, agent, path)
);
