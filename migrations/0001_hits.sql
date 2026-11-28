-- Daily counts of llms.txt reads and API calls, per agent (bot name or "browser").
-- No text, IPs or full user agents are stored.
CREATE TABLE IF NOT EXISTS hits (
  day   TEXT NOT NULL,           -- YYYY-MM-DD (UTC)
  path  TEXT NOT NULL,           -- /llms.txt or /api/convert
  agent TEXT NOT NULL,           -- e.g. ChatGPT-User, ClaudeBot, browser, other
  n     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, agent)
);
