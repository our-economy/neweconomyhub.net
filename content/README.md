# Adding content

This directory is the site's database — see [`../docs/DATA_MODEL.md`](../docs/DATA_MODEL.md)
for why. Everything here is added or edited via PR; there is no in-app form
and no admin UI. This file is the practical "how do I add a record" guide
(file format, slugs, tags, sourcing); `DATA_MODEL.md` is the conceptual
one; [`RESEARCH.md`](RESEARCH.md) is the methodology one — what a
research pass has to actually find before it's done. Read that one before
starting a new organization/event/forum research pass, and
[`../docs/RESEARCH_QUEUE.md`](../docs/RESEARCH_QUEUE.md) for the current list
of candidate organizations waiting for one.

## Check your work before opening the PR

```bash
npm run validate:content
```

This checks everything this file describes that a machine can check — slugs
match filenames, `organizationSlugs` actually resolve, `sourceType` is valid,
tags are lowercase-hyphenated, dates are real dates, research blocks agree
with the content that exists. It runs in CI, and again via `prebuild`, so
bad content can't reach a deploy — but running it yourself is faster than
waiting for a red check.

It doesn't check whether your research is any good. That's what the PR
review is for, which is exactly why it's worth having the mechanical part
automated.

## Before you add anything

**Check for an existing match first.** Full-text/tag search across
`content/` is the only dedup mechanism right now (see DECISIONS.md on why
that's weaker than semantic dedup and accepted as a known gap) — so it only
works if you actually look. Grep the target directory for the organization
name, obvious aliases, and its domain/URL before creating a new file. If a
close match exists, edit it rather than creating a near-duplicate
("Sustainable Business Alliance" vs "The Alliance for Sustainable
Business").

## File format

**JSON, one file per record.** Not Markdown-with-frontmatter — the build
step (`src/lib/content.ts`) only reads `*.json` files in these directories.
A `.md` file dropped here would never render anywhere — `validate:content`
fails on one for that reason, since silently vanishing is worse than an
error.

## Slugs and filenames

- Filename = `<slug>.json`, and the `slug` field inside must match the
  filename (`validate:content` enforces this).
- Slug = lowercase, hyphen-separated, derived from the name
  (`us-federation-of-worker-cooperatives`). Keep it short but unambiguous.
- `Event.organizationSlugs` / `Forum.organizationSlugs` (plural — a
  co-hosted event or forum can list more than one) must each exactly match
  an existing organization's `slug`. A typo would silently orphan the
  reference, so `validate:content` fails on any slug that doesn't resolve.

## Tags

Free-text `tags: string[]`, no fixed taxonomy exists yet. Convention so
far: lowercase, hyphen-separated (`worker-cooperatives`, not `Worker Coops`
or `worker_coops`). **Grep existing files for a tag before inventing a new
one** — `worker-cooperatives` and `worker-coops` describing the same thing
across different files defeats tag-based filtering just as badly as
duplicate organizations do.

## Provenance — required, not optional

Every organization/event/forum/person file must set:

- `sourceType`: `AI_GENERATED` if you (the agent) researched and wrote the
  content yourself; `AI_ASSISTED` if a human wrote it with your help;
  `HUMAN` only if a human wrote it directly. Default to `AI_GENERATED` when
  in doubt about which describes your process.

There is no `verified` field — don't add one. It was removed (see
[`../docs/DECISIONS.md`](../docs/DECISIONS.md)), and the validator rejects
it.

## Recurring events

Something that repeats is one `Event` with a `recurrence` block, not one
file per occurrence:

```json
"startAt": "2026-10-13",
"recurrence": {
  "schedule": "Second Tuesday of every month, 6pm CT",
  "rule": { "frequency": "MONTHLY", "weekday": "TU", "weekOfMonth": 2 },
  "confirmedAt": "2026-10-04"
}
```

- `schedule` (required) is shown to readers exactly as written. Put the
  time of day and timezone here — `startAt` is date-only.
- `rule` (optional) lets the site show the next date. Two shapes:
  `{ "frequency": "WEEKLY", "weekday": "WE" }` (add `"interval": 2` for
  every other week, counted from `startAt`), or
  `{ "frequency": "MONTHLY", "weekday": "TU", "weekOfMonth": 2 }` (`-1`
  for the last one in the month). If the cadence doesn't fit either —
  "twice a month, see calendar" — leave `rule` out; the event still lists,
  with "Recurring" in place of a date.
- `startAt` is a real occurrence the series runs from. With a `rule`, the
  validator checks that `startAt` actually lands on it.
- `endAt` is the last session of a finite series (a six-week workshop).
  Leave it out for something ongoing — the event then stays listed until
  someone removes it.
- `confirmedAt` is when you saw the cadence on the org's own site.
  `validate:content` warns once an open-ended one is over 90 days old,
  because a recurring event never expires by itself; when you re-check it,
  bump the date or delete the file.
- Slugs for recurring events drop the year (`cooperation-jackson-build-and-fight-series`),
  since the record isn't tied to one.

## Event times

Set `time` whenever the source gives a time of day — it's what makes "add
to calendar" create a timed entry instead of an all-day one:

```json
"startAt": "2026-11-19",
"time": { "start": "12:00", "end": "12:50", "timeZone": "America/New_York" }
```

- 24-hour `HH:MM`, in the event's own timezone as an IANA name
  (`America/New_York`, `America/Chicago`, `Europe/London`), or `UTC` when
  that's what the source gives — not `ET` or `EST`, which
  `validate:content` rejects.
- Use the timezone the source states. If it lists several ("1pm ET / 10am
  PT"), any one is fine; they're the same moment.
- Only set `end` if the source gives one or a duration ("90 minutes"). Don't
  guess — without it the entry just marks the start.
- On a recurring event it's the time of every session. Keep the time in
  `recurrence.schedule` too: that's the line readers see.
- Leave `time` out entirely when there's no time given (a multi-day
  conference, say); the entry is then all-day.

Recurring events with no `recurrence.rule` get no calendar entry at all —
the card says their dates vary — so a rule is worth adding wherever the
cadence fits one.

## Event links that survive the event

When you add an event, also set `archivedUrl` to a snapshot of its `url`.
Event pages are among the fastest-rotting links there are — rolling
calendars drop past events within days — and a past event whose only
source has vanished can't be checked. Look for an existing snapshot via
`https://archive.org/wayback/available?url=<url>`; if there isn't one,
`https://web.archive.org/save/<url>` creates one. Prefer a permalink
(an Eventbrite, Meetup, or city-calendar page for that one event) over an
org's rolling `/events` page for `url` itself when both exist.

**From an agent session, only part of that works.** As of 2026-10 in this
repo's sessions: WebFetch can't reach `web.archive.org` at all (so no Save
Page Now, no CDX index, no reading a snapshot's contents), and `curl` to
`archive.org` is rate-limited from the first request. What does work is
WebFetch on the availability API, which also takes a target date:
`https://archive.org/wayback/available?url=<url>&timestamp=YYYYMMDD`
returns the snapshot closest to that date. Check the timestamp before using
it — a rolling calendar's snapshot from before the event was listed is a
snapshot of the wrong page. If there's no usable one, leave `archivedUrl`
out and say so in the PR, so a human can create it.

## Recording what happened

Once an event has ended, a post-event check (see
[`RESEARCH.md`](RESEARCH.md#after-an-event-the-post-event-check)) records
its result:

```json
"outcome": {
  "checkedAt": "2026-10-28",
  "status": "HAPPENED",
  "links": [
    { "url": "https://www.youtube.com/watch?v=...", "kind": "RECORDING" },
    { "url": "https://example.org/news/recap", "kind": "RECAP" },
    { "url": "https://www.baystatebanner.com/...", "kind": "NEWS", "title": "Bay State Banner" }
  ],
  "notes": "Moved from Sept 26 to Oct 3 for weather; dates above are the real ones."
}
```

- `status`: `HAPPENED`, `CANCELLED`, or `UNCONFIRMED`. Anything but
  `HAPPENED` requires `notes` saying how you know.
- `links[].kind`: `RECORDING`, `RECAP`, `PHOTOS`, `NEWS`, or `OTHER`. These
  render on the site under the past event.
- `checkedAt` must be on or after the event's last day.
- Open-ended recurring events never get an `outcome` — they don't end.

As with `research`: **omit `outcome` if you didn't check.** Its absence is
how the validator knows an event is still due one.

## Recording the research pass

An organization may carry a `research` block recording what a
[`RESEARCH.md`](RESEARCH.md) pass looked for and what it concluded:

```json
"research": {
  "checkedAt": "2026-09-08",
  "events": "NONE_FOUND",
  "forums": "NONE_FOUND",
  "sourcesChecked": ["https://example.org/", "https://example.org/events"],
  "notRepresentable": ["Office hours are rolling booking slots, not a fixed date."],
  "notes": "Their mailing list is one-way, so it doesn't meet the Forum bar."
}
```

`events` and `forums` each answer one of RESEARCH.md's two questions with
`ADDED`, `NONE_FOUND`, or `FOUND_NOT_REPRESENTABLE`. **`NONE_FOUND` is a
result, not a gap** — that's the entire point of the block. Without it,
nothing in `content/` distinguishes "we checked and this org genuinely runs
nothing public" from "nobody has ever looked," and the two get treated the
same by anyone reading the files later, human or agent.

Rules `validate:content` enforces, so you don't have to remember them:

- `ADDED` requires an actual event/forum in `content/` referencing this org.
- `NONE_FOUND` requires that no such record exists.
- `FOUND_NOT_REPRESENTABLE` requires `notRepresentable` to say what was
  found, so a schema gap can't quietly swallow a real finding.
- `sourcesChecked` must be non-empty — an unauditable negative is just an
  assertion.

**Omit the block entirely if you didn't do the pass.** An empty or
invented one is worse than none: it converts "unknown" into a false
"checked."

## People

`content/people/` lists people to follow or read. The schema reasoning is
in [`../docs/DATA_MODEL.md`](../docs/DATA_MODEL.md).

- **Only link a channel you've confirmed belongs to this person.** Accept
  it if any of these holds:
  - their own website links to it;
  - the platform bio matches their known role (this rules out namesakes);
  - for LinkedIn, which can't be fetched, a search result whose headline
    names their organization.

  A plausible guess is not enough. Leave it out, and say so in `note` if
  it's worth a follow-up.
- **Check activity.** A Substack with no posts isn't worth following, so
  leave it out. Keep an account that has been quiet for months, but put
  the date in `note` ("Bluesky quiet since 2026-02.").
- **Channels run by the person's organization** are fine when the person
  has none of their own. Set `label` so readers know it's the org's account.
- **Record a search that found nothing.** If nothing could be confirmed,
  set `"links": []` rather than leaving the person out. Then the record
  shows that someone looked.
- **Tags are topics, never organization names.** Put membership in
  `organizationSlugs` if the org has a record, otherwise in `affiliations`.
- **No ranking.** Keep the description to what the person writes or talks
  about, and why that's worth reading.
- **Measure, then read.** After adding or changing links, run
  `npm run measure:posting -- <slug>` to write `postingCheck`. The page
  places the person from those numbers. The count is a keyword match, so
  read a sample of the posts of anyone you add: a newsletter with "Commons"
  in its name, or a blog stuffed with keywords, can pass without being
  about the movement.
- **Look for new people where the movement posts**, not among names you
  already know: accounts several solidarity-economy organizations follow
  on Bluesky, frequent posters under co-op hashtags on Mastodon (social.coop,
  mastodon.economiasocial.org, mastodon.scop.coop), Substack's search.

## Organization accounts

Organizations can have `links` too, under the same rules as people: confirm
each account (the organization's own site links it, the handle is its
domain, or the bio names it), then run `npm run measure:posting -- <slug>`.
Leave `links` out entirely if nobody has looked; an empty list is not
needed. Put `links` right after `tags`. When you add an organization that a
person's `affiliations` names, move that name to the person's
`organizationSlugs`. An organization added only for its accounts still
needs a research pass for events and forums (RESEARCH.md); until it has one,
say so in the PR and add it to docs/TODO.md.

## Sourcing, for the human reviewer's sake

The PR description should say where the facts came from (URLs you
researched, not just "researched online") — member counts, mission
statements, and founding dates are exactly the kind of claims a reviewer
can't verify at a glance. A PR that's easy to check gets merged faster than
one that asks for blind trust.

## Best-effort fields

`activityLevel` (1-5) and `memberCount` on organizations/forums are
optional signals, not verified facts — see DATA_MODEL.md. Leave them out
rather than guessing a number you can't ground in something you actually
read (a stated membership figure, a visible community size, etc).

## Podcast AI disclosure

Not relevant to organizations/events/forums, but if you're ever adding a
`PodcastEpisode`: `aiGenerated: true` must never ship without a non-null
`aiDisclosure` string. See `PROJECT_BRIEF.md` and `DATA_MODEL.md`.
