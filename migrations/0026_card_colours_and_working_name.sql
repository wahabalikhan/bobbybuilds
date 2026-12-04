-- The home page's newest-first layout: every project card is filled with its own colour, and a
-- project can be marked as having a working name.
--
-- Working name: a small "Working name" tag beside the project's name on its card, and "working name"
-- beside the "Building …" pill under my name when it's the project being built.
ALTER TABLE projects ADD COLUMN is_working_name INTEGER NOT NULL DEFAULT 0 CHECK (is_working_name IN (0, 1));

-- Card colour (src/lib/card-themes.ts): the old card style ids become colours. '' stays white.
UPDATE projects SET card_theme = 'blue', updated_at = unixepoch() * 1000 WHERE card_theme = 'realtechjobs-blue';
UPDATE projects SET card_theme = 'blue-grey', updated_at = unixepoch() * 1000 WHERE card_theme = 'portfolio-pins';

-- Worklog: green, a working name, its card art, and its waiting list link (with ?ref= so the
-- visits it sends are counted, and #join to land on the form).
UPDATE projects
SET card_theme = 'green',
    is_working_name = 1,
    screenshot_path = '/screenshots/worklog-card-art.webp',
    links = '[{"label":"Join the waiting list","url":"https://worklog.bobbybuilds.app/?ref=bobbybuilds#join"}]',
    updated_at = unixepoch() * 1000
WHERE slug = 'worklog';

-- Newest project first: Worklog, RealTechJobs, Portfolio. BobbyBuilds (hidden from the public
-- page) keeps its place.
UPDATE projects SET sort_order = 2, updated_at = unixepoch() * 1000 WHERE slug = 'worklog';
UPDATE projects SET sort_order = 3, updated_at = unixepoch() * 1000 WHERE slug = 'realtechjobs';
UPDATE projects SET sort_order = 4, updated_at = unixepoch() * 1000 WHERE slug = 'portfolio';
