-- Worklog: a timer and invoicing app for UK freelancers, for Mac and iPhone. Its website
-- (https://worklog.bobbybuilds.app) is live with a waiting list; the apps come next.
--
-- "Coming soon" is its own column, like "Paused" (0012): SQLite can't change the status CHECK
-- without rebuilding projects, which would cascade-delete every page view. The stored status
-- underneath is 'building', and the app shows one status (paused wins, then coming soon).
ALTER TABLE projects ADD COLUMN is_coming_soon INTEGER NOT NULL DEFAULT 0 CHECK (is_coming_soon IN (0, 1));

-- What it runs on, after its place on the public card ("Project 03 · Mac and iPhone"). '' = none.
ALTER TABLE projects ADD COLUMN platforms TEXT NOT NULL DEFAULT '' CHECK (length(platforms) <= 40 AND platforms NOT GLOB '*' || char(10) || '*');

-- Worklog goes straight after RealTechJobs, so the live product comes first: anything after
-- RealTechJobs moves down one place.
UPDATE projects SET sort_order = sort_order + 1, updated_at = unixepoch() * 1000
WHERE sort_order > (SELECT sort_order FROM projects WHERE slug = 'realtechjobs');

-- Shown on the public page straight away (not "hidden until its first visit": its site isn't
-- tracked yet). Its public key is for the t.js snippet (public keys aren't secret: they're in every
-- page's HTML); a secret key, for sending numbers, is made later under Settings → Connection.
-- The link labels the post's button ("Join the waiting list" in place of "Try Worklog").
INSERT OR IGNORE INTO projects (
	slug, name, tagline, status, is_coming_soon, platforms, site_url, health_url, allowed_origins, links,
	public_key, keys_created_at, show_public, show_on_first_visit, sort_order, started_on, screenshot_path, screenshot_alt
)
VALUES (
	'worklog',
	'Worklog',
	'A timer and invoicing app for UK freelancers who bill by the hour or the day.',
	'building',
	1,
	'Mac and iPhone',
	'https://worklog.bobbybuilds.app/',
	'https://worklog.bobbybuilds.app/',
	'["https://worklog.bobbybuilds.app"]',
	'[{"label":"Join the waiting list","url":"https://worklog.bobbybuilds.app/"}]',
	'pk_chc8VXyaeH3VV4rofN3dmLDo',
	unixepoch() * 1000,
	1,
	0,
	COALESCE((SELECT sort_order FROM projects WHERE slug = 'realtechjobs'), (SELECT max(sort_order) FROM projects), 0) + 1,
	'2026-12-03',
	'/screenshots/worklog-card-art.webp',
	'Worklog on a Mac and an iPhone, with a timer running and an invoice ready to issue'
);

-- Like every new project, visitors is its public headline number.
INSERT OR IGNORE INTO metrics (project_id, key, label, source, is_public, is_headline, sort_order)
SELECT id, 'visitors', 'Visitors', 'collector', 1, 1, 1 FROM projects WHERE slug = 'worklog';

-- Room for the waiting list count, sent later through /v1/metrics. It has no values yet, so it
-- shows nowhere (never a zero) until the first one arrives.
INSERT OR IGNORE INTO metrics (project_id, key, label, source, is_public, sort_order)
SELECT id, 'waiting_list', 'On the waiting list', 'product', 1, 2 FROM projects WHERE slug = 'worklog';

-- The journey entry, published on 3 December 2026 (09:00 UTC, like the others). Its text is the
-- post's first paragraph; the rest is in content/journey/building-worklog-a-timer-that-writes-the-invoice.md.
INSERT OR IGNORE INTO journey_entries (slug, title, body_md, project_id, is_published, published_at, type, link_url)
SELECT
	'building-worklog-a-timer-that-writes-the-invoice',
	'Building Worklog: a timer that writes the invoice',
	'My first contract invoice was harder than it should have been. I hadn’t tracked my hours, so I rebuilt a month from memory, pieced together what I’d done each day, and re-exported the PDF every time something needed fixing.',
	id,
	1,
	1796288400000,
	'building',
	'https://worklog.bobbybuilds.app/'
FROM projects WHERE slug = 'worklog';
