import { IMAGES } from "./images.generated";

export type ImageSet = { src: string; srcSet: string; width: number; height: number };

/**
 * How a project card shows its picture, from the image's name: "-phone" in the name (rtj-phone-job)
 * is a phone screenshot, drawn in a CSS phone frame; a name ending "-art" (worklog-card-art) is
 * artwork on a transparent background, drawn 300px wide and cropped by the card; anything else is
 * shown full width along the card's bottom, whole (use one that's already framed, like
 * portfolio-showcase).
 */
export type PictureStyle = "phone" | "art" | "full";

export function pictureStyle(nameOrPath: string): PictureStyle {
	const name = nameOrPath.replace(/^\/screenshots\//, "").replace(/\.webp$/, "");
	return /(^|-)phone(-|$)/.test(name) ? "phone" : /-art$/.test(name) ? "art" : "full";
}

/**
 * A screenshot's WebP copies (public/screenshots/, made by npm run build:images) for an <img>'s src
 * and srcset. Takes its name ("rtj-desktop") or its full-size path ("/screenshots/rtj-desktop.webp",
 * as saved in a project's Settings). Null when there's no such image.
 */
export function imageSet(nameOrPath: string | null | undefined): ImageSet | null {
	if (!nameOrPath) return null;
	const name = nameOrPath.replace(/^\/screenshots\//, "").replace(/\.webp$/, "");
	const image = IMAGES[name];
	if (!image) return null;
	const full = image.widths.at(-1)!;
	return {
		src: `/screenshots/${name}.webp`,
		srcSet: image.widths.map((w) => `/screenshots/${name}${w === full ? "" : `-${w}`}.webp ${w}w`).join(", "),
		width: image.width,
		height: image.height,
	};
}
