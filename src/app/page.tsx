import type { Metadata } from "next";
import { SiteFooter } from "@/components/public/footer";
import { GitHubCard, IntroCard, LatestJourneyCard, ProjectCard } from "@/components/public/home";
import { NumberTiles, type TilesData } from "@/components/public/number-tiles";
import { SiteHeader, SkipLink } from "@/components/public/site-header";
import { PublicTracker } from "@/components/public/tracker";
import { formatDay, formatLongMonth, formatMonth } from "@/lib/format";
import { daysBuilding } from "@/lib/days";
import { PUBLIC_PAGE } from "@/lib/layout";
import { getSnapshot } from "@/lib/public/get";
import { journeyPosts } from "@/lib/public/journey";
import type { PublicProject } from "@/lib/public/snapshot";
import { homeTitle, owner } from "@/lib/site";

// Reads the public snapshot (rebuilt from the roll-ups every 10 minutes) on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: { absolute: homeTitle },
	openGraph: { title: homeTitle },
	twitter: { title: homeTitle },
	description: owner.bio,
	alternates: { canonical: "/" },
};

/** Statuses shown on the public page. Ideas and retired projects aren't, for now. */
const SHOWN = new Set(["live", "building", "soon", "paused"]);

/**
 * The bento home page, newest project first. Everything comes from the public snapshot, plus
 * content/now.ts and the journey post files.
 *
 * - Desktop (xl, 1280px and up), a 4-column grid: the intro (2 columns) with the number tiles 2 × 2
 *   under it, beside the two newest projects (a column each, 674px tall, so the section ends where
 *   the old featured card did and both cards end above the fold on a 14-inch laptop); then the
 *   other projects and Latest from the journey (2 columns each); then GitHub activity, full width.
 * - Tablet (md, 768 to 1279px), 2 columns: the intro full width, the two newest projects side by
 *   side, the tiles in one row of four, the other projects and the journey, then GitHub.
 * - Phone: one column, in the page's order: intro, the two newest projects, the tiles, the other
 *   projects, the journey, GitHub.
 *
 * Projects are numbered from the oldest ("Project 01" is the last in the order). The pill under my
 * name is the newest project that isn't live ("Building Worklog"), or content/now.ts's status.
 */
export default async function Home() {
	const snapshot = await getSnapshot();
	const projects = snapshot.projects.filter((p) => SHOWN.has(p.status));
	const top = projects.slice(0, 2);
	const rest = projects.slice(2);
	const number = (p: PublicProject) => projects.length - projects.indexOf(p);
	const newestNotLive = projects.find((p) => p.status !== "live");
	const building = newestNotLive ? { name: newestNotLive.name, workingName: newestNotLive.workingName } : null;
	const posts = journeyPosts(snapshot);
	const { profile, money, today } = snapshot;
	// From xl the two newest projects sit in columns 3 and 4, spanning the intro's row and the tiles' row.
	const topPlace = ["xl:col-start-3", "xl:col-start-4"];

	const tiles: TilesData = {
		building: profile.buildingSince && profile.buildingSince <= today ? { days: daysBuilding(profile.buildingSince, today), since: formatDay(profile.buildingSince) } : null,
		visitors: { value: snapshot.visitors30, previous: snapshot.visitorsPrev30, daily: snapshot.visitorsDaily.map((d) => d.value) },
		money: money
			? {
					monthShort: formatMonth(money.month).slice(0, 3),
					monthLong: formatLongMonth(money.month),
					runningPence: money.runningPence,
					toolsPence: money.toolsPence,
					revenuePence: money.revenuePence,
					running: money.running,
					tools: money.tools,
				}
			: null,
	};

	return (
		<div className="public-theme min-h-screen bg-page font-sans text-ink">
			<PublicTracker />
			<SkipLink />
			<SiteHeader />
			<main id="content" className={`${PUBLIC_PAGE} grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 xl:grid-rows-[minmax(0,1fr)_auto]`}>
				<IntroCard building={building} className="md:col-span-2 xl:col-start-1 xl:row-start-1" />
				{top.map((p, i) => (
					<ProjectCard key={p.slug} project={p} number={number(p)} today={today} anchor={i === 0} eager className={`${topPlace[i]} xl:row-span-2 xl:row-start-1 xl:h-[674px]`} />
				))}
				<NumberTiles data={tiles} tilesClass="md:col-span-2 xl:col-start-1 xl:row-start-2" panelClass="md:col-span-2 xl:col-span-4" />
				{rest.map((p) => (
					<ProjectCard key={p.slug} project={p} number={number(p)} today={today} className="xl:col-span-2" />
				))}
				{posts.length > 0 && <LatestJourneyCard posts={posts} className="xl:col-span-2" />}
				<GitHubCard github={snapshot.activity?.github ?? null} className="md:col-span-2 xl:col-span-4" />
			</main>
			<SiteFooter year={Number(today.slice(0, 4))} />
		</div>
	);
}
