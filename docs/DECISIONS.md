# Decisions

Short log of architectural calls and the reasoning behind them, so later
readers (human or agent) don't relitigate settled questions without the
context that settled them. Newest first.

## 2026-12-07: Organizations get `links` too, and share one "Who to follow" page with people

**Decision**: `Organization` takes the same optional `links` and
`postingCheck` as `Person` (`ChannelLink`, formerly `PersonLink`).
`npm run measure:posting` measures both, against the same bar. `/people` is
now "Who to follow", with its own item in the site menu, and lists the
organizations and publications that meet the bar in a section of their own,
between the people who post about the movement and those who rarely do.
Every organization with links shows them under "Follow" on its own page,
measured or not.

**Why**: Measuring for the people rebuild showed organizations post about
the movement far more than individuals: co-op news outlets, federations and
research centres sat at 50-100% on topic where most people sat under 10%.
For someone who wants the movement's news every week, they are the best
feeds, and a separate "sources" type would have duplicated what
`Organization` already holds (name, description, site, tags, geography).
One page with one bar keeps the answer to "who should I follow?" in one
place; the menu item makes it findable, where before `/people` was linked
only from the home page.

**What was added**: Accounts for 22 existing organizations, each confirmed
the way people's are (the org's own site links it, the handle is its
domain, or the bio names it). 14 new organization records for publications
and movement bodies found by measuring (Co-op News, GEO, Cooperatives
Europe, Co-operatives UK, the Co-operative Party, RIPESS, and others).
Those 14 have no `research` block yet: nobody has checked them for events
or forums (docs/TODO.md). People whose `affiliations` named one of them
now point at it through `organizationSlugs`.

**Topic match**: The keyword list gained camel-case hashtags
(#SocialSolidarityEconomy, #WorkerCoops, #MutualAid), which the
word-boundary patterns missed. No person's placement changed when everyone
was re-measured with it; RIPESS went from 22% to 61% and Cooperation
Jackson, whose mutual-aid posts are all hashtags, from 5% to 22%.

## 2026-12-07: People are listed by what they post, measured, not by reputation

**Decision**: `/people` leads with "Posts about the movement": people whose
recent posts are measurably about co-ops, the solidarity and social economy,
the commons, mutual aid and community ownership. `npm run measure:posting`
(`scripts/measure-posting.mjs`) reads each person's recent posts on Bluesky,
Mastodon and their newsletter feed, counts the ones that match a topic
keyword list, and writes the counts to the record's `postingCheck`. A person
is in the first section if any one platform shows at least 20% of recent
posts on topic, at least one such post a month, and a post in the last 90
days (`src/lib/posting.ts`). Everyone else who is living goes under "Known
for this work, rarely post about it".

**Why**: The first list was built from names well known in or near the
movement, and the checks confirmed that accounts were theirs and recently
active, never what they posted. The maintainer sampled about 20 accounts
and found little about the movement. Measuring confirmed it: of the 43
people with Bluesky accounts, 34 were at or under 10% on topic and 15 at
0%. The people who do post about the movement were mostly not on the list.
They were found by starting from the movement instead: accounts followed by
several solidarity-economy organizations on Bluesky, frequent posters under
co-op hashtags on Mastodon, and Substack's profile search. 20 of them were
added; 3 people from the original list also pass.

**What can't be measured**: X, LinkedIn and Threads can't be read without
an account or a paid or approved API, so links there are shown but never
count towards the bar. A person with only those links is "not measured".

**Limits**: The keyword match is crude. It misses a post that only names a
particular co-op, and it matches a passing mention, so candidates near the
line were read by hand before being added. Six hand-checked candidates were
dropped as false positives (a link-farm blog, a self-promoting author,
newsletters with "Commons" in a section name, a fundraising feed), and one
for an unconfirmable identity. The topics deliberately leave out degrowth
and macroeconomics: the page is for news of the movement, not commentary on
the economy. Organizations and publications post far more about the
movement than individuals do; they were added the same day (next entry up).

## 2026-12-04: People are a content type; their tags are topics, organizations are relations

**Decision**: `content/people/` holds one record per person worth following
or reading (`Person` in `src/lib/content-types.ts`), shown at `/people`.
The record exists for its `links`: each platform where the person
publishes (Bluesky, Substack, LinkedIn, X, Mastodon, YouTube, a
newsletter, a website). Tags are topics the person is active in or known
for, drawn from the same vocabulary as organizations, events and forums.
They are never organization names. Membership goes in
`organizationSlugs`, which resolves to `content/organizations/` exactly as
it does on events and forums. Affiliations with no organization record
are plain text in `affiliations`.

**Why**: The list started as `docs/PEOPLE_TO_FOLLOW.md`, compiled to answer
"whom should I follow, and where?". As a doc it couldn't be filtered, and
nothing checked its links. Organization-name tags would have duplicated
data the site already models: they'd drift from the org records, and an
org page couldn't list its people. A relation can do both.

Three outcomes are kept apart on purpose, as with the `research` block:

- **Has channels.** `links` is non-empty.
- **Checked, none found.** `links` is `[]`. That is a recorded result, not
  missing data.
- **Still worth reading.** `deceased: true` marks people who have died but
  are still widely read. They are listed separately, with nothing to
  follow.

`checkedAt` dates the link check, because accounts go quiet and move. The
validator warns once a check is a year old.

There is no ranking and no "influence" score. The list is unranked by
design: it's a reading list, not a who's who.

The first 127 records were converted from that doc, which is now removed.
Their known gaps carry over:

- Voices from the Global South are thin, especially people writing in
  Spanish, Portuguese or French. The searches were English-first.
- X/Twitter and YouTube were searched directly on 2026-12-04: YouTube
  through the YouTube Data API, X through web search limited to x.com.
  An X profile was added only when its bio tied it to the person's
  organization or role. X activity can't be checked that way, so an X
  link means the account exists, not that it is active. YouTube channels
  with no upload in about two years were left out. The last 25 people
  were searched on YouTube on 2026-12-05, after the API quota reset.
- A few people with common names were left out rather than guessed at.

## 2026-11-27: The repo moves into the Our Economy GitHub org, as `neweconomyhub.net`

**Decision**: The repo was transferred from `pinodeca/new-economy-hub` to
`our-economy/neweconomyhub.net` (renamed in the same step). The site,
domain and Azure resources are unchanged.

**Why**: New Economy Hub is now presented as one of Our Economy's projects
(oureconomy.net says so on `/ideas/where-we-fit/`). Keeping it in the org
means work on the hub shows up in the org's public contribution history
(which, for now, is how Our Economy records contributions), lets other
maintainers be added through org teams, and puts its issues next to the
movement's other projects. The name follows the org's convention of naming
a website repo after its domain (`our-economy/oureconomy.net`).

The hub stays open to every group, whatever its approach: being an Our
Economy project doesn't mean listing or favoring Our Economy. Operational
details of the move are in `docs/INFRASTRUCTURE.md` (GitHub section).

## 2026-11-27: Licenses — AGPL-3.0 for code, CC BY-SA 4.0 for content

**Decision**: The code is licensed AGPL-3.0 (`LICENSE`). The content —
every record under `content/`, the written text on the site, and `docs/` —
is licensed CC BY-SA 4.0 (`LICENSE-CONTENT`). Until now the repo had no
license at all, which meant "all rights reserved" despite being public.

**Why**: The hub is becoming one of Our Economy's projects (and is expected
to move into the `our-economy` GitHub org), so it uses the same licenses as
oureconomy.net. Copyleft fits a directory meant to be a shared,
organization-agnostic resource: anyone can reuse or fork the listings, as
long as what they build on them stays open too. Without a license,
contributions couldn't safely be accepted and the site couldn't honestly be
called open source.

## 2026-10-21: "Add to calendar" is static files, plus an optional `Event.time`

**Decision**: Every upcoming event card gets a Google Calendar link and an
`.ics` download, and `/events.ics` carries every upcoming event as a feed
people can subscribe to (Google, Apple, Outlook). All of it is generated at
build time by `src/lib/calendar.ts`, through `force-static` route handlers,
so the site stays a static export; the daily rebuild keeps the feed current.
To make entries timed rather than all-day, `Event` gains an optional `time`
(`start`, optional `end`, IANA `timeZone`), applied to every day or
occurrence of the event.

**Why**: Getting an event into someone's calendar is the shortest path from
"found it" to "showed up", which is the site's whole point. `.ics` covers
Apple, Outlook, and nearly everything else; Google gets its own link because
it won't open an `.ics` from a click. A third-party widget was the
alternative, and lost: it adds a client-side script and a dependency on an
outside service for something a build step can do. The one library added,
`timezones-ical-library`, supplies VTIMEZONE definitions — the part of
iCalendar that's easy to get subtly wrong across DST changes.

`time` is separate from `startAt` rather than turning it into a datetime
because the date-only `startAt` is load-bearing (the upcoming/past split, the
recurrence rule check) and every existing record would otherwise need
rewriting. Times live in the event's own timezone, not UTC, so a 6pm-ET
weekly meeting stays at 6pm across a DST change. `end` is optional so a
source that only gives a start time doesn't force a guessed duration; such
an entry marks the start only.

**What it gives up**: recurring events without a `rule` get no calendar
entry. Their cadence ("last Wednesday, except November") has no faithful
RRULE, and a repeating entry on the wrong days is worse than none, so the
card says the dates vary instead. Repeating entries start at the next
occurrence rather than `startAt`, so adding one doesn't backfill past
sessions.

## 2026-10-04: Past events get a post-event check, recorded on the event

**Decision**: Keep past events, and add two optional `Event` fields:
`outcome` (a post-event check — did it happen, plus links to recordings,
recaps, photos, press) and `archivedUrl` (a snapshot of the event page,
taken when the event is added). `validate:content` warns when an event
ended more than 30 days ago with no `outcome`.

**Why**: Checking the five events that had passed by 2026-10-04 showed
past events going wrong in three ways, none of which the repo could see.
One was simply wrong: the Stone Maps reception moved from Sept 26 to
Oct 3 for weather. Three of seven events linked to Boston Ujima Project's
rolling calendar, which had already dropped two of them. And recaps lag:
a week after the Worker Co-op Conference, its own site still called it
upcoming. A past event is a record of what an org actually does, and a
recording is still useful to a reader — but only if someone goes back.

Modeled the same way as `Organization.research`, and for the same reason:
absence has to mean "nobody checked," so a check that found nothing
(`UNCONFIRMED`, with notes) is distinguishable from no check at all.

**Not done (yet)**: a scheduled agent that runs the check and opens the PR
(IDEAS.md). The 30-day warning makes the backlog visible in CI first; the
automation can come once the manual check has shown what it involves.

## 2026-10-04: Recurring events are a field on `Event`, not a new type

**Decision**: Add an optional `recurrence` block to `Event` — a required
plain-language `schedule`, an optional machine-readable `rule` (weekly,
every N weeks, or nth/last weekday of the month), and a required
`confirmedAt` date. Rolling-booking office hours and dateless "periodic"
things stay out of scope.

**Why**: Four organizations' research passes hit this, and it was
suppressing real content: Cooperation Jackson runs monthly programming and
showed zero events. A separate content type was the alternative, and lost
because a reader asks one question of both — "what can I show up to?" —
and every other `Event` field (hosts, city vs. virtual, barrier to entry,
tags, geography) applies unchanged. A second type would duplicate all of
that and add a third list to the events page and every org page.

The `rule` is deliberately tiny rather than RFC 5545 RRULE: it covers
every cadence actually found (every Wednesday; second Tuesday; third
Saturday; monthly councils) and nothing speculative, and a cadence it can't
express still lists — `schedule` alone, shown as "Recurring." `schedule`
is required even when `rule` is present because it carries the time of day,
which the date-only `startAt` can't.

**What it gives up**: automatic expiry. A one-off event drops off the site
on its own date; an open-ended recurring one lists until someone removes
it, even if the org quietly stopped. `confirmedAt` is shown on the card,
and `validate:content` warns once it's 90 days old — a warning, not a
failure, so a stale schedule prompts a re-check without blocking deploys.
Rolling booking (a Calendly link) was excluded because there's no time a
reader can turn up; it's a contact method, and belongs with the org.

## 2026-09-09: Remove the `verified` flag

**Decision**: Drop `verified` from `Provenance` entirely — from the type,
every content file, the validator, and the "AI-generated · Unverified"
line on every card. `sourceType` stays and is still shown.

**Why**: The flag described a process that doesn't exist. The founder
isn't running a verification standard they'd stand behind, so every
record was permanently `false` and "Unverified" was a label with no path
to ever reading anything else. The original framing — "the PR merge *is*
the verification step" — made it worse: if merging verifies, then every
record in `main` is verified and the flag should read `true`, which
nobody wanted to claim. `sourceType` already tells a reader who wrote a
record, and "it's in `main`" already tells them a human merged it.

**What it gives up**: a place to record a real verification later. That's
fine — if more people and an actual standard show up, the field can come
back then, meaning something specific. The validator now *rejects* a
`verified` key rather than ignoring it, so it can't drift back in through
habit or stale docs before that decision is made on purpose.

## 2026-09-09: Next 16 — accept Turbopack rather than pin webpack

**Decision**: Upgrade to Next 16.3.4 and run on Turbopack, which Next 16
makes the default bundler for both `next dev` and `next build`, instead of
pinning the previous pipeline with `--webpack`. Tailwind stays exactly as
it was: `@tailwindcss/postcss` plus `postcss.config.mjs`, no bundler flag
in either npm script.

**Why**: The upgrade was worth doing on its own — it clears the `postcss`
advisory that `npm audit` had been reporting as accepted-but-unfixable,
since the fix only ever existed above Next 16. Once upgrading, the real
question was whether to keep webpack.

Taking the default won because the thing that made Turbopack risky here
turned out to be obsolete. `CLAUDE.md` carried a warning that Turbopack
would need `@tailwindcss/turbopack` wired through `next.config.ts`, and
that mixing the two silently serves unstyled pages. Turbopack now
processes PostCSS config files natively, so the existing setup needed no
change — verified rather than assumed, by checking computed styles in a
browser (`text-2xl` → 24px, `max-w-3xl` → 768px, `rounded-lg` → 8px) and
confirming the emitted stylesheet actually contains Tailwind utilities.
Pinning `--webpack` would have meant carrying a flag, and an
increasingly off-the-beaten-path build, to avoid a problem that no longer
exists.

**What it gives up**: webpack-specific escape hatches, notably custom Sass
functions (`sassOptions.functions`), which Turbopack can't execute. This
repo uses no Sass. `next build --webpack` remains available if Turbopack
ever causes trouble.

**Also changed by the upgrade**: `eslint-config-next` 16 ships flat configs
directly, so `eslint.config.mjs` no longer goes through the
`@eslint/eslintrc` `FlatCompat` bridge — importing it that way now throws
a circular-structure error rather than working. And Next 16 requires
`jsx: "react-jsx"` in `tsconfig.json`; the build rewrites the file itself
if it's set to `preserve`, so that change is committed rather than left to
reappear on every build.

## 2026-09-06: No database for v1 — static site + git-based content

**Decision**: No Postgres/HorizonDB. Content (organizations, events,
forums) lives as git-tracked files, added/edited via PR, and the site
builds to fully static HTML (`output: "export"` in `next.config.ts`),
deployed to Azure Static Web Apps with no server process.

**Why**: The original plan (see git history — this repo briefly had a full
Prisma + Postgres/HorizonDB schema) assumed a database was needed. Working
through it:

- **Data volume doesn't require it.** This is a niche-topic directory
  site — realistically low thousands of rows, ever, across
  orgs/events/forums combined. Not a scale problem.
- **The concurrent-write argument for Postgres doesn't hold once agents
  write via PRs.** Git's merge process already serializes writes; there's
  no concurrent-write hazard for a database to protect against.
- **The site doesn't need a live backend.** Content only changes when a PR
  merges, never from a live user request (no accounts, no public
  submissions yet — see below). That means no per-request server logic is
  needed at all: a fully static site works, which is simpler and cheaper
  to run than App Service/Container Apps.
- **Query power isn't lost, just moved to build time.** A build step can
  load all content files into a throwaway SQLite database to do joins,
  filtering, and full-text search, then discard it — real SQL power
  without running a database server. See `docs/DATA_MODEL.md`.
- **The "agent proposes, human approves" philosophy maps naturally onto
  git PRs** — arguably a better fit than a database + a moderation UI
  we'd have to build ourselves. Review-and-merge *is* the approval step.

**What this gives up, on purpose**: semantic/fuzzy dedup across
agent-sourced entries (e.g. "Sustainable Business Alliance" vs. "The
Alliance for Sustainable Business") is weaker with plain SQLite full-text
search than with vector embedding similarity. If this turns out to matter
in practice, look at the `sqlite-vec` extension (adds vector search to
SQLite, still no server) before reaching for a hosted vector database.

**Not abandoned, deferred**: Azure HorizonDB was chosen originally partly
as a deliberate learning goal (the founder works on Azure's Postgres
managed service team), independent of whether the site technically needs
it. That goal is still valid — it's just decoupled from this project's
critical path now. Worth revisiting if: data volume genuinely grows past
what static generation handles comfortably, dedup quality becomes a real
problem SQLite can't solve, or public submissions get built (which need a
live write endpoint of *some* kind, database or otherwise) and Postgres
ends up being the natural place to land that data. The conditions are
also noted under **Public submissions** in `docs/IDEAS.md`.

**What got reverted to get here**: `prisma/schema.prisma`,
`prisma7.config.ts`, the `@prisma/client`/`prisma` npm packages, and the
Prisma-fetched agent-skill docs under `.agents/skills/` and
`.claude/skills/` were all removed. The schema modeling itself wasn't
wasted — it's carried forward as plain TypeScript types in
`src/lib/content-types.ts`.

## No roadmap

**Decision (2026-09-09)**: `docs/ROADMAP.md` is deleted. Planning now lives
in two files — [`IDEAS.md`](IDEAS.md) for things still being thought about,
and [`TODO.md`](TODO.md) for things where the thinking is finished and only
the doing is left. An item moves from one to the other when a call gets
made.

**Why**: the roadmap described a sequencing discipline the project doesn't
actually have. Its "Next, in order" list was four numbered steps that were
all finished, and the real process is the founder using the site himself and
picking up whatever catches his interest from a much longer list of ideas. A
document that implies committed order when the order isn't committed is
worse than no document: it goes stale silently, and it makes an honest
working style look like a failure to execute.

This is not a claim that roadmaps are bad — it's that this project is one
person working by interest, with no dependencies on anyone else's schedule
and nothing being promised to anyone. If that changes (more contributors,
funding, anything with a date attached to it), a roadmap becomes worth its
upkeep again and can come back.

**What was kept**: the "later / not yet scoped in detail" items moved to
`IDEAS.md` under "Carried over from the old roadmap"; the out-of-scope list
became the section below. The "Done" section was dropped — git history and
the running site both record that better than a hand-maintained list.

## Explicitly out of scope for now

- Payments / paid membership.
- User accounts.

Both were listed in the old roadmap and remain true. They are recorded here
rather than in `IDEAS.md` because they're decisions about what this project
*isn't*, which is exactly what this file is for — an idea list is where
things go to be reconsidered, and neither of these is currently up for
reconsideration.
