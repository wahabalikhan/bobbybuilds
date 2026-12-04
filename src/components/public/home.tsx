import Link from "next/link";
import { now } from "@content/now";
import { formatDay, formatWhole } from "@/lib/format";
import { cardTheme } from "@/lib/card-themes";
import { imageSet, pictureStyle } from "@/lib/images";
import { journeyType } from "@/lib/journey-types";
import { CARD, EYEBROW } from "@/lib/layout";
import { PROFILE_PHOTO } from "@/lib/logos.generated";
import { RECENT_DAYS } from "@/lib/public/product-line";
import { postHref, type JourneyPost } from "@/lib/public/journey";
import { siteLink } from "@/lib/public/site-link";
import type { PublicGithub, PublicProject } from "@/lib/public/snapshot";
import { addDays } from "@/lib/days";
import { owner } from "@/lib/site";
import { Arrow, ArrowOut, CARD_FOCUS, NEW_TAB, PILL, pillButton, StatusPill, STRETCHED_LINK } from "./bits";
import { ContributionGrid } from "./mono-charts";

/** Big card headings: weight 800, tight letter spacing. */
const HEADING = "font-extrabold tracking-[-0.035em]";

/** "Project 01": the project's number, counting from the oldest (see the home page). */
const projectNumber = (n: number) => `Project ${String(n).padStart(2, "0")}`;

/** Section headings on the home page's cards (Latest from the journey, GitHub activity). */
const SECTION_HEADING = `text-2xl ${HEADING}`;

/** The profile photo (public/profile.*), or the initial until there is one. */
function Photo() {
	const size = "h-[72px] w-[72px] sm:h-[84px] sm:w-[84px] xl:h-[72px] xl:w-[72px]";
	if (PROFILE_PHOTO) {
		// eslint-disable-next-line @next/next/no-img-element -- one small local photo
		return <img src={PROFILE_PHOTO} alt={`Photo of ${owner.firstName}`} width={168} height={168} className={`${size} shrink-0 rounded-full object-cover`} />;
	}
	return (
		<span role="img" aria-label={`${owner.firstName}'s initial`} className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-ink text-3xl font-bold text-white`}>
			{owner.firstName.slice(0, 1)}
		</span>
	);
}

/** What I'm building, for the pill under my name: the newest project that isn't live. */
export type Building = { name: string; workingName: boolean };

/**
 * The intro: photo, name and what I'm building (the pill, in the Building colours: "Building
 * Worklog", with "working name" beside it when that project has Working name on; content/now.ts's
 * status when no project is being built), the big headline (the page's h1: about 4 lines on a 390px
 * phone, 44px on two lines from xl, where it shares its row with two project cards), the intro line
 * and the LinkedIn, X and GitHub links.
 */
export function IntroCard({ building, className }: { building: Building | null; className: string }) {
	const links = owner.links.filter((l) => l.label !== "Email");
	const pill = building ? `Building ${building.name}` : now.status;
	return (
		<section aria-labelledby="intro-heading" className={`${CARD} flex flex-col p-7 sm:p-9 xl:p-7 ${className}`}>
			<div className="flex items-center gap-4 sm:gap-6">
				<Photo />
				<div className="min-w-0">
					<p className="text-[15px] text-muted">{owner.name}</p>
					{pill && (
						<p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
							<span className="inline-flex items-center gap-2 rounded-full bg-building-bg px-3 py-1.5 text-[15px] font-medium leading-tight text-building">
								<span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-building" />
								{pill}
							</span>
							{building?.workingName && <span className="text-[15px] text-muted">working name</span>}
						</p>
					)}
				</div>
			</div>
			<h1 id="intro-heading" className={`mt-10 max-w-[760px] text-[clamp(2.375rem,10vw,3.5rem)] leading-[0.98] sm:mt-14 xl:mt-4 xl:text-[44px] ${HEADING}`}>
				{owner.headline}
			</h1>
			<div className="mt-8 flex flex-col gap-6 sm:mt-auto sm:pt-12 lg:flex-row lg:items-end lg:justify-between lg:gap-8 xl:flex-col xl:items-start xl:gap-4 xl:pt-5">
				<p className="max-w-[480px] text-[17px] leading-[1.55] text-ink-2 xl:max-w-none xl:text-[16px]">{owner.bio}</p>
				<ul className="flex shrink-0 flex-wrap gap-2" aria-label="Find me on">
					{links.map((link) => (
						<li key={link.url}>
							<a href={link.url} target="_blank" rel="noopener noreferrer me" className={pillButton("quiet")}>
								{link.label}
								{NEW_TAB}
							</a>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}

/** A project's latest public product numbers (open jobs, companies), when they're under a week old. */
function liveNumbers(project: PublicProject, today: string) {
	const earliest = addDays(today, -RECENT_DAYS);
	return project.numbers.filter((n) => n.kind === "latest" && n.figure !== null && n.latestDay !== null && n.latestDay >= earliest).slice(0, 2);
}

/** The card's picture, by its style (pictureStyle): in a phone frame, as 300px art, or full width; always cut off by the card's bottom edge. */
function Picture({ project, eager }: { project: PublicProject; eager: boolean }) {
	const shot = imageSet(project.screenshot?.src);
	if (!shot || !project.screenshot) return null;
	const loading = eager ? "eager" : "lazy";
	const style = pictureStyle(shot.src);
	if (style === "phone") {
		return (
			<div className="-mb-7 mt-auto flex justify-center pt-10 sm:-mb-8">
				<div className="h-[340px] w-[232px] max-w-full overflow-hidden rounded-t-[40px] border-[10px] border-b-0 border-ink bg-ink shadow-[0_-20px_60px_-20px_rgb(10_20_80/0.45)]">
					{/* eslint-disable-next-line @next/next/no-img-element -- static WebP with srcset, from npm run build:images */}
					<img src={shot.src} srcSet={shot.srcSet} sizes="212px" width={shot.width} height={shot.height} alt={project.screenshot.alt} loading={loading} className="h-full w-full rounded-t-[30px] object-cover object-top" />
				</div>
			</div>
		);
	}
	if (style === "art") {
		return (
			// 300px wide from 16px inside the card's left edge; the card crops what doesn't fit.
			<div className="-mx-7 -mb-7 mt-auto pl-4 pt-10 sm:-mx-8 sm:-mb-8 xl:pt-6">
				{/* eslint-disable-next-line @next/next/no-img-element -- static WebP with srcset, from npm run build:images */}
				<img src={shot.src} srcSet={shot.srcSet} sizes="300px" width={shot.width} height={shot.height} alt={project.screenshot.alt} loading={loading} className="block h-auto w-[300px] max-w-none" />
			</div>
		);
	}
	return (
		// Edge to edge (out of the card's side padding), whole, at the bottom when the row makes the card taller.
		<div className="-mx-7 -mb-7 mt-auto pt-8 sm:-mx-8 sm:-mb-8">
			{/* eslint-disable-next-line @next/next/no-img-element -- static WebP with srcset, from npm run build:images */}
			<img
				src={shot.src}
				srcSet={shot.srcSet}
				sizes="(min-width: 1280px) 592px, (min-width: 768px) calc(50vw - 32px), calc(100vw - 48px)"
				width={shot.width}
				height={shot.height}
				alt={project.screenshot.alt}
				loading={loading}
				className="block h-auto w-full"
			/>
		</div>
	);
}

/**
 * A project's card, filled with its Card colour (src/lib/card-themes.ts): its number and status
 * pill, its name (with a "Working name" tag when that's on), its one-liner, its live numbers, what it
 * runs on and its call to action ("Join the waiting list", its own link to its site: siteLink), then
 * its picture cut off by the card's bottom edge. The name is the card's link to its site.
 */
export function ProjectCard({ project, number, today, anchor = false, eager = false, className }: { project: PublicProject; number: number; today: string; anchor?: boolean; eager?: boolean; className: string }) {
	const theme = cardTheme(project.theme);
	const numbers = liveNumbers(project, today);
	const cta = siteLink(project);
	return (
		<article
			id={anchor ? "projects" : undefined}
			className={`${theme.className} lift relative ${CARD_FOCUS} flex scroll-mt-6 flex-col overflow-hidden rounded-[28px] bg-project-bg p-7 text-project-ink sm:p-8 ${theme.id ? "" : "border border-line"} ${className}`}
		>
			<div className="flex items-center justify-between gap-3">
				<p className={`${EYEBROW} text-project-ink-2`}>{projectNumber(number)}</p>
				<StatusPill status={project.status} up={project.up} on={theme.dark ? "dark" : theme.id ? "light" : "tint"} />
			</div>
			<div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
				<h2 className={`text-[2.25rem] leading-none xl:text-[2.125rem] ${HEADING}`}>
					{project.siteUrl ? (
						<a href={project.siteUrl} target="_blank" rel="noopener noreferrer" data-card-link className={STRETCHED_LINK}>
							{project.name}
							{NEW_TAB}
						</a>
					) : (
						project.name
					)}
				</h2>
				{project.workingName && <span className={`${PILL} border border-project-ink/60`}>Working name</span>}
			</div>
			{project.pitch && <p className="mt-4 text-[17px] leading-relaxed text-project-ink-2">{project.pitch}</p>}
			{numbers.length > 0 && (
				<dl className="mt-7 flex flex-wrap gap-x-8 gap-y-4">
					{numbers.map((n) => (
						<div key={n.key} className="flex flex-col-reverse">
							<dt className="mt-1 text-[15px] text-project-ink-2">{n.label.toLowerCase()}</dt>
							<dd className={`tabular text-[2.5rem] leading-none ${HEADING}`}>{formatWhole(n.figure!)}</dd>
						</div>
					))}
				</dl>
			)}
			{(project.platforms || cta) && (
				<div className="mt-5 text-[17px] leading-relaxed">
					{project.platforms && <p className="text-project-ink-2">{project.platforms}</p>}
					{cta && (
						<a
							href={cta.url}
							target="_blank"
							rel="noopener noreferrer"
							className="relative z-10 -mx-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 font-semibold underline underline-offset-4 hover:decoration-2 focus-visible:outline-project-ink"
						>
							{cta.label}
							<ArrowOut />
							{NEW_TAB}
						</a>
					)}
				</div>
			)}
			<Picture project={project} eager={eager} />
		</article>
	);
}

/** GitHub activity: the live contribution grid, with the year's total and longest streak. */
export function GitHubCard({ github, className }: { github: PublicGithub | null; className: string }) {
	return (
		<section aria-labelledby="github-heading" className={`${CARD} p-7 sm:p-8 ${className}`}>
			<div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
				<h2 id="github-heading" className={SECTION_HEADING}>
					GitHub activity
				</h2>
				{github && (
					<p className="text-[15px] text-muted">
						<strong className="tabular font-semibold text-ink">{formatWhole(github.total)}</strong> contributions in the last year
						<span aria-hidden> · </span>
						longest streak <strong className="tabular font-semibold text-ink">{formatWhole(github.longestStreak)}</strong> day{github.longestStreak === 1 ? "" : "s"}
					</p>
				)}
			</div>
			<div className="mt-6">{github ? <ContributionGrid firstDay={github.firstDay} counts={github.counts} /> : <p className="text-[15px] text-muted">No GitHub activity to show yet.</p>}</div>
		</section>
	);
}

/** A journey entry's date and type in small mono capitals ("9 Nov · Decision"). */
export function EntryMeta({ post }: { post: JourneyPost }) {
	return (
		<span className={`${EYEBROW} block leading-4 text-muted`}>
			<time dateTime={post.day}>{formatDay(post.day)}</time>
			<span aria-hidden> · </span>
			{journeyType(post.type).label}
		</span>
	);
}

/** The 4 newest journey entries, each opening its post (hairlines between them), then "See the full journey". */
export function LatestJourneyCard({ posts, className }: { posts: JourneyPost[]; className: string }) {
	return (
		<section aria-labelledby="latest-heading" className={`${CARD} flex flex-col p-7 sm:p-8 ${className}`}>
			<h2 id="latest-heading" className={SECTION_HEADING}>
				Latest from the journey
			</h2>
			<ul className="mt-6 divide-y divide-line border-t border-line">
				{posts.slice(0, 4).map((p) => (
					<li key={p.slug}>
						<Link href={postHref(p.slug)} className="group -mx-2 block rounded-xl px-2 py-4">
							<EntryMeta post={p} />
							<span className="mt-1.5 block text-[18px] font-semibold leading-snug text-ink underline-offset-4 group-hover:text-accent group-hover:underline">{p.title}</span>
						</Link>
					</li>
				))}
			</ul>
			<Link href="/journey" className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start pt-4 text-[17px] font-semibold text-ink underline underline-offset-4 hover:text-accent">
				See the full journey <Arrow />
			</Link>
		</section>
	);
}
