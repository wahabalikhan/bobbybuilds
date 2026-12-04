import { describe, expect, it } from "vitest";
import { fetchWaitingListStats, parseWaitingListStats, sourcesOver, statsUrl } from "@/lib/admin/waiting-list";
import { addDays } from "@/lib/days";
import { lastWaitingListRead, recordWaitingListRead } from "@/lib/db/waiting-list";
import { createProject, db } from "../helpers";

const refs = (bobbybuilds = 0, linkedin = 0, x = 0, none = 0) => ({ bobbybuilds, linkedin, x, none });
const day = (date: string, byRef = refs()) => ({ date, total: Object.values(byRef).reduce((a, b) => a + b, 0), byRef });

function body(overrides: Record<string, unknown> = {}) {
	const daily = Array.from({ length: 30 }, (_, i) => day(addDays("2026-11-05", i)));
	daily[29] = day("2026-12-04", refs(1, 2, 0, 1));
	daily[0] = day("2026-11-05", refs(0, 5, 0, 0));
	return { generatedAt: "2026-12-04T10:00:00Z", total: 50, last7: 4, last30: 9, byRef: refs(1, 7, 0, 1), daily, ...overrides };
}

const answer = (json: unknown, status = 200) => (async () => new Response(JSON.stringify(json), { status })) as unknown as typeof fetch;

describe("waiting list stats", () => {
	it("reads the expected shape, and adds up each source over 7 and 30 days", () => {
		const stats = parseWaitingListStats(body())!;
		expect(stats).toMatchObject({ total: 50, last7: 4, last30: 9, generatedAt: Date.parse("2026-12-04T10:00:00Z") });
		expect(sourcesOver(stats, 7)).toEqual({ bobbybuilds: 1, linkedin: 2, x: 0, none: 1, other: 0 });
		expect(sourcesOver(stats, 30)).toEqual({ bobbybuilds: 1, linkedin: 7, x: 0, none: 1, other: 0 });
	});

	it("puts unknown sources under other, so the counts still add up", () => {
		const b = body();
		b.daily[29] = { date: "2026-12-04", total: 3, byRef: { ...refs(1), github: 2 } } as never;
		expect(sourcesOver(parseWaitingListStats(b)!, 7).other).toBe(2);
	});

	it("refuses anything else as a whole", () => {
		for (const bad of [
			null,
			[],
			body({ total: -1 }),
			body({ last7: 1.5 }),
			body({ last30: "9" }),
			body({ generatedAt: "yesterday" }),
			body({ daily: [] }),
			body({ daily: [day("2026-12-04"), day("2026-12-03")] }),
			body({ daily: [day("2026-02-30")] }),
			body({ daily: [{ date: "2026-12-04", total: 1, byRef: { linkedin: -1 } }] }),
		]) {
			expect(parseWaitingListStats(bad)).toBeNull();
		}
	});

	it("sends the token as a bearer header, and never follows a redirect", async () => {
		let seen: RequestInit | undefined;
		const fetcher = (async (_url: string, init: RequestInit) => {
			seen = init;
			return new Response(JSON.stringify(body()));
		}) as unknown as typeof fetch;
		const result = await fetchWaitingListStats("https://worklog.bobbybuilds.app/api/stats", "secret", fetcher);
		expect(result.ok).toBe(true);
		expect(new Headers(seen?.headers).get("Authorization")).toBe("Bearer secret");
		expect(seen?.redirect).toBe("manual");
	});

	it("says why it couldn't load, without throwing", async () => {
		const url = "https://worklog.bobbybuilds.app/api/stats";
		expect(await fetchWaitingListStats(url, "")).toEqual({ ok: false, reason: "the stats token (STATS_TOKEN) isn't set up yet" });
		expect(await fetchWaitingListStats(url, "t", answer({}, 401))).toEqual({ ok: false, reason: "the site answered 401" });
		expect(await fetchWaitingListStats(url, "t", answer({ total: 1 }))).toEqual({ ok: false, reason: "the answer wasn't in the expected shape" });
		const offline = (async () => {
			throw new TypeError("network");
		}) as unknown as typeof fetch;
		expect(await fetchWaitingListStats(url, "t", offline)).toEqual({ ok: false, reason: "the site couldn't be reached" });
	});

	it("only reads from the fixed address, or one on this computer", () => {
		expect(statsUrl("portfolio")).toBeNull();
		expect(statsUrl("worklog")).toBe("https://worklog.bobbybuilds.app/api/stats");
		expect(statsUrl("worklog", "http://127.0.0.1:5556/api/stats")).toBe("http://127.0.0.1:5556/api/stats");
		expect(statsUrl("worklog", "https://evil.example/api/stats")).toBe("https://worklog.bobbybuilds.app/api/stats");
		expect(statsUrl("worklog", "http://localhost.evil.example/")).toBe("https://worklog.bobbybuilds.app/api/stats");
	});

	it("records when it last worked", async () => {
		const project = await createProject();
		expect(await lastWaitingListRead(db, project)).toBeNull();
		await recordWaitingListRead(db, project, 1000);
		await recordWaitingListRead(db, project, 2000);
		expect(await lastWaitingListRead(db, project)).toBe(2000);
	});
});
