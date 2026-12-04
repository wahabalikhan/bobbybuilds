/**
 * What I'm working on. Only `status` is shown now: it's the pill under my name in the intro when no
 * project is being built (otherwise the pill names the newest project that isn't live). The Now
 * card that showed the rest was removed. Edit this file, then deploy. Plain UK English.
 */
export const now: Now = {
	/** The pill under my name when no project is being built ("Building RealTechJobs"). Empty to hide it. */
	status: "Building RealTechJobs",
	/** The card's heading. */
	title: "Tidying every job ad into one clear layout",
	/** A sentence or two under it. */
	text: "The engine only goes live for a company once it’s right 98% of the time. It now covers most jobs on the board.",
	/** Optional: a progress bar at the bottom. Leave it out (or set it to null) to hide the bar. */
	progress: { label: "Jobs with the clear layout", percent: 74 },
};

export type Now = {
	status: string;
	title: string;
	text: string;
	progress?: { label: string; percent: number } | null;
};
