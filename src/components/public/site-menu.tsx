"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Wordmark } from "@/components/wordmark";
import { PUBLIC_PAGE } from "@/lib/layout";
import { site } from "@/lib/site";
import { NEW_TAB } from "./bits";

type NavLink = { label: string; href: string };

/** Lets the page scroll again (it's stopped while the menu is open). */
function unlock() {
	document.documentElement.style.overflow = "";
}

/** The round 48px buttons that open and close the menu, in the same place. */
const ROUND = "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full";

/**
 * The phone menu (under 768px, where the header's links don't fit): a round 48px menu button that
 * opens a full-screen ink overlay with the wordmark and a close button in the same place, the
 * header's links at 40px, a full-width white "Say hello" and the LinkedIn, X and GitHub links.
 *
 * While it's open: focus stays inside it (Tab and Shift+Tab wrap), Escape, the close button or any
 * link closes it, and the page behind doesn't scroll. When it closes, focus goes back to the menu
 * button (without scrolling, so a link to a section of the page still lands there). It also closes
 * if the window grows to 768px, where the header shows its links again.
 */
export function SiteMenu({ nav, email, social }: { nav: readonly NavLink[]; email: string; social: readonly NavLink[] }) {
	const [open, setOpen] = useState(false);
	const id = useId();
	const button = useRef<HTMLButtonElement>(null);
	const panel = useRef<HTMLDivElement>(null);
	const closeButton = useRef<HTMLButtonElement>(null);
	const wasOpen = useRef(false);

	// Unlocks scrolling straight away (before a link's navigation scrolls to its section), then closes.
	const close = useCallback(() => {
		unlock();
		setOpen(false);
	}, []);

	useEffect(() => {
		if (open) {
			document.documentElement.style.overflow = "hidden";
			closeButton.current?.focus();
		} else if (wasOpen.current) {
			button.current?.focus({ preventScroll: true });
		}
		wasOpen.current = open;
		return unlock;
	}, [open]);

	useEffect(() => {
		if (!open) return;
		const wide = window.matchMedia("(min-width: 768px)");
		const onChange = () => wide.matches && close();
		wide.addEventListener("change", onChange);
		return () => wide.removeEventListener("change", onChange);
	}, [open, close]);

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			event.preventDefault();
			close();
			return;
		}
		if (event.key !== "Tab" || !panel.current) return;
		const focusable = [...panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
		const first = focusable[0];
		const last = focusable.at(-1)!;
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	};

	return (
		<>
			<button ref={button} type="button" aria-label="Open menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(true)} className={`${ROUND} border border-line bg-card text-ink md:hidden`}>
				<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
					<path d="M3 5.5h14M3 10h14M3 14.5h14" />
				</svg>
			</button>
			{open && (
				<div
					ref={panel}
					id={id}
					role="dialog"
					aria-modal="true"
					aria-label="Menu"
					onKeyDown={onKeyDown}
					className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-ink text-white md:hidden"
				>
					<div className={`${PUBLIC_PAGE} flex min-h-full flex-col pb-10`}>
						<div className="flex items-center justify-between gap-6 pb-6 pt-8 sm:pt-10">
							<Link href="/" aria-label={site.name} onClick={close} className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-white">
								<Wordmark icon large inverse />
							</Link>
							<button ref={closeButton} type="button" aria-label="Close menu" onClick={close} className={`${ROUND} border border-white/25 focus-visible:outline-white`}>
								<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
									<path d="M5 5l10 10M15 5L5 15" />
								</svg>
							</button>
						</div>
						<nav aria-label="Main" className="mt-10">
							<ul className="space-y-3">
								{nav.map((item) => (
									<li key={item.href}>
										<Link href={item.href} onClick={close} className="inline-flex min-h-14 items-center rounded-lg text-[40px] font-extrabold leading-none tracking-[-0.035em] focus-visible:outline-white">
											{item.label}
										</Link>
									</li>
								))}
							</ul>
						</nav>
						<div className="mt-auto pt-16">
							<a href={email} onClick={close} className="inline-flex h-14 w-full items-center justify-center rounded-full bg-white text-[17px] font-semibold text-ink focus-visible:outline-white">
								Say hello
							</a>
							<ul className="mt-5 flex flex-wrap gap-x-6" aria-label="Find me on">
								{social.map((link) => (
									<li key={link.href}>
										<a href={link.href} target="_blank" rel="noopener noreferrer me" onClick={close} className="inline-flex min-h-11 items-center text-[17px] text-white/80 underline underline-offset-4 hover:text-white focus-visible:outline-white">
											{link.label}
											{NEW_TAB}
										</a>
									</li>
								))}
							</ul>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
