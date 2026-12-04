/**
 * Card colours for a project's card on the public page, chosen in the project's Settings (On the
 * public page → Card colour) and stored as projects.card_theme (migrations 0024 and 0026). '' is
 * the white card. Each colour is a class in globals.css (.card-blue …) that sets the card's
 * --project-bg, --project-ink, --project-ink-2 and --project-pill, with every text colour's
 * contrast noted there (4.5:1 or more, pills included).
 *
 * To add one: add it here and its class in globals.css, checking every text colour's contrast on
 * it. No migration is needed: the CHECK only limits the id's shape.
 */
export type CardTheme = {
	id: string;
	label: string;
	/** Plain words for the Card colour field's hint. */
	hint: string;
	/** Its class in globals.css. */
	className: string;
	/** White text on a strong colour: the status pill is translucent white. Otherwise dark text, and a white pill. */
	dark: boolean;
};

export const CARD_THEMES: readonly CardTheme[] = [
	{ id: "", label: "White", hint: "White, with a thin outline.", className: "card-white", dark: false },
	{ id: "blue", label: "Blue", hint: "RealTechJobs blue, with white text.", className: "card-blue", dark: true },
	{ id: "green", label: "Green", hint: "A deep green, with white text.", className: "card-green", dark: true },
	{ id: "blue-grey", label: "Blue-grey", hint: "A soft blue-grey, with dark text (it matches Portfolio's screenshot).", className: "card-blue-grey", dark: false },
];

/** The theme for a stored id; an unknown id is the white card. */
export function cardTheme(id: string): CardTheme {
	return CARD_THEMES.find((t) => t.id === id) ?? CARD_THEMES[0];
}

export function isCardTheme(id: string): boolean {
	return CARD_THEMES.some((t) => t.id === id);
}
