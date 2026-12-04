import type { PublicProject } from "./snapshot";

/** The same address without its query and hash, for comparing a link with the site address. */
function page(url: string): string | null {
	try {
		const u = new URL(url);
		return `${u.origin}${u.pathname}`;
	} catch {
		return null;
	}
}

/**
 * The project's own call to action: its first link (projects.links) that points at its own site
 * address, query and hash aside ("Join the waiting list" → https://worklog.bobbybuilds.app/?ref=bobbybuilds#join).
 * Shown on its card and as its posts' button. Null when it has none (links to elsewhere, like
 * Portfolio's LinkedIn, don't count).
 */
export function siteLink(project: Pick<PublicProject, "links" | "siteUrl">): { label: string; url: string } | null {
	const site = project.siteUrl ? page(project.siteUrl) : null;
	return (site && project.links.find((l) => page(l.url) === site)) || null;
}
