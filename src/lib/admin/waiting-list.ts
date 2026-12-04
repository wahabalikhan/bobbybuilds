/**
 * Waiting list stats, read on the server from a project's own /api/stats with STATS_TOKEN (a
 * Wrangler secret, sent as "Authorization: Bearer …"). Never called from the browser, and the
 * stats are never stored: only the time they last loaded (src/lib/db/waiting-list.ts).
 *
 * The response (dates are the site's own days, Europe/London):
 *   { generatedAt, total, last7, last30, byRef: { bobbybuilds, linkedin, x, none },
 *     daily: [{ date, total, byRef }, …30 days, oldest first] }
 * Anything else is refused as a whole, so a half-understood response never shows.
 */

/** Projects with a waiting list, and where their stats are. The address is fixed here, never taken from Settings, so the token only ever goes to this site. */
export const WAITING_LISTS: Record<string, string> = {
	worklog: "https://worklog.bobbybuilds.app/api/stats",
};

/** The sources, in the order they're shown. "none" is a sign-up without a ?ref=. */
export const SOURCES = [
	{ key: "bobbybuilds", name: "BobbyBuilds" },
	{ key: "linkedin", name: "LinkedIn" },
	{ key: "x", name: "X" },
	{ key: "none", name: "Direct" },
] as const;

export type SourceKey = (typeof SOURCES)[number]["key"] | "other";
export type SourceCounts = Record<SourceKey, number>;

export type WaitingListStats = {
	generatedAt: number;
	total: number;
	last7: number;
	last30: number;
	daily: { date: string; total: number; byRef: SourceCounts }[];
};

export type WaitingListResult = { ok: true; stats: WaitingListStats } | { ok: false; reason: string };

const MAX_BYTES = 64 * 1024;
const TIMEOUT_MS = 4000;
const MAX_COUNT = 10_000_000;

const count = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= MAX_COUNT;

function isDay(value: unknown): value is string {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** The four known sources, plus anything else under "other" (so the counts still add up). Null if any value isn't a count. */
function parseByRef(value: unknown): SourceCounts | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;
	const counts: SourceCounts = { bobbybuilds: 0, linkedin: 0, x: 0, none: 0, other: 0 };
	const entries = Object.entries(value as Record<string, unknown>);
	if (entries.length > 50) return null;
	for (const [key, n] of entries) {
		if (!count(n)) return null;
		if (key in counts && key !== "other") counts[key as SourceKey] += n;
		else counts.other += n;
	}
	return counts;
}

/** The stats, or null when the response isn't the expected shape. */
export function parseWaitingListStats(json: unknown): WaitingListStats | null {
	if (!json || typeof json !== "object" || Array.isArray(json)) return null;
	const body = json as Record<string, unknown>;
	const generatedAt = typeof body.generatedAt === "string" ? Date.parse(body.generatedAt) : NaN;
	if (!Number.isFinite(generatedAt)) return null;
	if (!count(body.total) || !count(body.last7) || !count(body.last30)) return null;
	if (!Array.isArray(body.daily) || body.daily.length === 0 || body.daily.length > 60) return null;
	const daily: WaitingListStats["daily"] = [];
	for (const item of body.daily as unknown[]) {
		if (!item || typeof item !== "object") return null;
		const { date, total, byRef } = item as Record<string, unknown>;
		const refs = parseByRef(byRef);
		if (!isDay(date) || !count(total) || !refs) return null;
		// Oldest first, one entry per day.
		if (daily.length && date <= daily[daily.length - 1].date) return null;
		daily.push({ date, total, byRef: refs });
	}
	return { generatedAt, total: body.total, last7: body.last7, last30: body.last30, daily };
}

/** The stats address: the fixed one, or (local testing only) WAITING_LIST_STATS_URL when it's on this computer. */
export function statsUrl(slug: string, override?: string): string | null {
	const fixed = WAITING_LISTS[slug];
	if (!fixed) return null;
	if (override) {
		try {
			const url = new URL(override);
			if (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return url.toString();
		} catch {
			// Not an address: use the fixed one.
		}
	}
	return fixed;
}

/** Reads the stats. Never throws: a problem comes back as a short reason. */
export async function fetchWaitingListStats(url: string, token: string | undefined, fetcher: typeof fetch = fetch): Promise<WaitingListResult> {
	if (!token) return { ok: false, reason: "the stats token (STATS_TOKEN) isn't set up yet" };
	try {
		const response = await fetcher(url, {
			headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
			// A redirect could take the token somewhere else: treat it as a failure.
			redirect: "manual",
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (response.status !== 200) return { ok: false, reason: `the site answered ${response.status}` };
		const text = await response.text();
		if (text.length > MAX_BYTES) return { ok: false, reason: "the answer was too big" };
		let json: unknown;
		try {
			json = JSON.parse(text);
		} catch {
			return { ok: false, reason: "the answer wasn't JSON" };
		}
		const stats = parseWaitingListStats(json);
		return stats ? { ok: true, stats } : { ok: false, reason: "the answer wasn't in the expected shape" };
	} catch (error) {
		return { ok: false, reason: error instanceof Error && error.name === "TimeoutError" ? "the site took too long to answer" : "the site couldn't be reached" };
	}
}

/** Adds up each source over the last `days` entries (the site's own days, so it matches its last7 and last30). */
export function sourcesOver(stats: WaitingListStats, days: number): SourceCounts {
	const sum: SourceCounts = { bobbybuilds: 0, linkedin: 0, x: 0, none: 0, other: 0 };
	for (const day of stats.daily.slice(-days)) for (const key of Object.keys(sum) as SourceKey[]) sum[key] += day.byRef[key];
	return sum;
}
