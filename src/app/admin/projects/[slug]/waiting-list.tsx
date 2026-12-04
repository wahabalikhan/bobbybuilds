import type { ReactNode } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { StatusBadge } from "@/components/charts";
import { WeekChart } from "@/components/public/mono-charts";
import { fetchWaitingListStats, SOURCES, sourcesOver, statsUrl, type SourceCounts, type WaitingListResult } from "@/lib/admin/waiting-list";
import { dailySeries, rangeTotals } from "@/lib/db/dashboard";
import type { Project } from "@/lib/db/projects";
import { lastRollupOk, lastWaitingListRead, recordWaitingListRead } from "@/lib/db/waiting-list";
import { addDays } from "@/lib/days";
import { formatLongUkTime, formatPercent, formatWhole } from "@/lib/format";

const HEADING = "text-[15px] font-medium tracking-tight";

/** The heading, and what's shown while the stats load (the rest of the Overview doesn't wait for them). */
export function WaitingListLoading() {
	return (
		<section aria-label="Waiting list">
			<h2 className={HEADING}>Waiting list</h2>
			<p className="mt-4 text-sm text-muted">Loading…</p>
		</section>
	);
}

type Visitors = { last7: number; last30: number; series: { day: string; value: number }[] };

/**
 * A project's waiting list (Worklog): visitors (HQ's own roll-ups), sign-ups and the total so far
 * (the site's /api/stats, read here on the server), conversion, and sign-ups by source, for the
 * last 7 and 30 days whatever the range above; then visitors and sign-ups per day for 30 days.
 * Each source fails on its own: its figures become "–", with "Couldn't load" and when it last worked.
 */
export async function WaitingList({ project, today, now }: { project: Project; today: string; now: number }) {
	const { env } = await getCloudflareContext({ async: true });
	const db = env.DB;
	const url = statsUrl(project.slug, env.WAITING_LIST_STATS_URL);
	if (!url) return null;
	const from7 = addDays(today, -6);
	const from30 = addDays(today, -29);

	const [visitors, signups] = await Promise.all([
		Promise.all([rangeTotals(db, project.id, from7, today), rangeTotals(db, project.id, from30, today), dailySeries(db, project.id, "visitors", from30, today)])
			.then(([a, b, series]): Visitors => ({ last7: a.visitors, last30: b.visitors, series }))
			.catch(() => null),
		fetchWaitingListStats(url, env.STATS_TOKEN),
	]);

	// When each source last worked: now if it just did, else the last good time on record.
	const [visitorsOk, signupsOk] = await Promise.all([
		visitors ? now : lastRollupOk(db).catch(() => null),
		signups.ok ? recordWaitingListRead(db, project.id, now).then(() => now, () => now) : lastWaitingListRead(db, project.id).catch(() => null),
	]);

	const stats = signups.ok ? signups.stats : null;
	const by7 = stats ? sourcesOver(stats, 7) : null;
	const by30 = stats ? sourcesOver(stats, 30) : null;
	const conversion = (s: number | undefined, v: number | undefined) => (s === undefined || v === undefined || v === 0 ? null : s / v);
	// The chart runs over HQ's days (UTC); the site's days are Europe/London, at most an hour apart.
	const signupsByDay = new Map(stats?.daily.map((d) => [d.date, d.total]) ?? []);
	const days30 = visitors ? visitors.series.map((d) => d.day) : Array.from({ length: 30 }, (_, i) => addDays(from30, i));
	const signupsChart = days30.map((day) => ({ day, value: signupsByDay.get(day) ?? 0 }));
	const showOther = (by30?.other ?? 0) > 0;

	return (
		<section aria-labelledby="waiting-list-heading">
			<h2 id="waiting-list-heading" className={HEADING}>
				Waiting list
			</h2>
			<p className="mt-0.5 text-sm text-muted">The last 7 and 30 days, whatever the range above.</p>

			<div className="mt-4 space-y-4">
				{(!visitors || !signups.ok) && (
					<div className="space-y-1">
						{!visitors && <Problem part="Visitors" lastOk={visitorsOk} />}
						{!signups.ok && <Problem part="Sign-ups" reason={(signups as Extract<WaitingListResult, { ok: false }>).reason} lastOk={signupsOk} />}
					</div>
				)}

				<div className="rounded-2xl border border-line bg-card p-4">
					{stats && (
						<p className="mb-4 flex flex-wrap items-baseline gap-x-2 text-ink-2">
							<span className="text-3xl font-semibold tracking-tight tabular text-ink">{formatWhole(stats.total)}</span>
							{stats.total === 1 ? "sign-up" : "sign-ups"} so far
						</p>
					)}
					<table aria-label="Waiting list, last 7 and 30 days" className="w-full table-fixed text-sm tabular">
						<thead className="text-muted">
							<tr>
								<th className="pb-1 text-left font-medium">
									<span className="sr-only">Figure</span>
								</th>
								<th className="w-28 pb-1 text-right font-medium">Last 7 days</th>
								<th className="w-28 pb-1 text-right font-medium">Last 30 days</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-line">
							<Row label="Visitors" a={visitors?.last7} b={visitors?.last30} />
							<Row label="Sign-ups" a={stats?.last7} b={stats?.last30} />
							<Row
								label="Conversion"
								a={visitors && stats ? formatPercent(conversion(stats.last7, visitors.last7), 1) : undefined}
								b={visitors && stats ? formatPercent(conversion(stats.last30, visitors.last30), 1) : undefined}
							/>
						</tbody>
						<tbody className="divide-y divide-line">
							<tr>
								<th scope="rowgroup" colSpan={3} className="pt-5 pb-1 text-left font-medium text-muted">
									Sign-ups by source
								</th>
							</tr>
							{SOURCES.map((s) => (
								<Row key={s.key} label={s.name} a={by7?.[s.key]} b={by30?.[s.key]} />
							))}
							{showOther && <Row label="Somewhere else" a={(by7 as SourceCounts).other} b={(by30 as SourceCounts).other} />}
						</tbody>
					</table>
				</div>

				<div className="rounded-2xl border border-line bg-card p-4">
					<h3 className="text-sm font-medium">Visitors per day</h3>
					<div className="mt-3">
						{visitors ? (
							<WeekChart
								period="day"
								height={120}
								unfinishedLast
								weeks={visitors.series}
								label={`${project.name}: visitors per day, last 30 days, ${formatWhole(visitors.last30)} in total. Today so far is dashed.`}
							/>
						) : (
							<p className="text-sm text-muted">Couldn&rsquo;t load.</p>
						)}
					</div>
					<h3 className="mt-6 text-sm font-medium">Sign-ups per day</h3>
					<div className="mt-3">
						{stats ? (
							<WeekChart
								period="day"
								height={96}
								unit={["sign-up", "sign-ups"]}
								unfinishedLast
								weeks={signupsChart}
								label={`${project.name}: waiting list sign-ups per day, last 30 days, ${formatWhole(stats.last30)} in total. Today so far is dashed.`}
							/>
						) : (
							<p className="text-sm text-muted">Couldn&rsquo;t load.</p>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}

/** "Sign-ups: Couldn't load, because … Last worked 4 December 2026, 10:00." */
function Problem({ part, reason, lastOk }: { part: string; reason?: string; lastOk: number | null }) {
	const when = lastOk ? `Last worked ${formatLongUkTime(lastOk)}.` : "It hasn’t worked yet.";
	return (
		<p>
			<StatusBadge status="warning" label={`${part}: Couldn’t load${reason ? `, because ${reason}` : ""}. ${when}`} />
		</p>
	);
}

/** A row of the table: a figure (or text, like a percentage) for 7 and 30 days; undefined is "couldn't load". */
function Row({ label, a, b }: { label: string; a: number | string | undefined; b: number | string | undefined }) {
	const cell = (value: number | string | undefined): ReactNode =>
		value === undefined ? (
			<>
				<span aria-hidden>–</span>
				<span className="sr-only">Couldn&rsquo;t load</span>
			</>
		) : typeof value === "number" ? (
			formatWhole(value)
		) : (
			value
		);
	return (
		<tr>
			<th scope="row" className="py-1.5 text-left font-normal">
				{label}
			</th>
			<td className="py-1.5 text-right">{cell(a)}</td>
			<td className="py-1.5 text-right">{cell(b)}</td>
		</tr>
	);
}
