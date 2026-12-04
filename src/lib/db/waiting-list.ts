/** When a project's waiting list stats last loaded (migration 0027). Only the time is stored. */

export async function recordWaitingListRead(db: D1Database, projectId: number, at: number): Promise<void> {
	await db
		.prepare("INSERT INTO waiting_list_reads (project_id, last_ok_at) VALUES (?1, ?2) ON CONFLICT (project_id) DO UPDATE SET last_ok_at = excluded.last_ok_at")
		.bind(projectId, at)
		.run();
}

export async function lastWaitingListRead(db: D1Database, projectId: number): Promise<number | null> {
	const row = await db.prepare("SELECT last_ok_at FROM waiting_list_reads WHERE project_id = ?1").bind(projectId).first<{ last_ok_at: number }>();
	return row?.last_ok_at ?? null;
}

/** When the 5-minute job (which rebuilds today's visitor roll-up) last finished without a problem. */
export async function lastRollupOk(db: D1Database): Promise<number | null> {
	const row = await db
		.prepare("SELECT finished_at FROM job_runs WHERE task = 'frequent' AND ok = 1 AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 1")
		.first<{ finished_at: number }>();
	return row?.finished_at ?? null;
}
