-- When each project's waiting list stats (its own /api/stats, read on the server with STATS_TOKEN)
-- last loaded, so the Overview can say "Couldn't load" with the time it last worked. Only the
-- time: the stats themselves are read fresh each time and never stored.
CREATE TABLE waiting_list_reads (
	project_id INTEGER PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
	last_ok_at INTEGER NOT NULL CHECK (last_ok_at > 0)
) STRICT;
