#!/usr/bin/env node
// Tests for scripts/validate-content.mjs.
//
// A validator nobody has ever seen fail is not a guardrail, it's decoration —
// especially here, where it's the thing standing between an agent-authored PR
// and the live site. Each case below breaks the content in one specific way
// and asserts the validator both fails and says something useful about why.
//
// Runs against a throwaway copy of content/ in the OS temp directory; the real
// content/ is never modified. No test framework, no dependencies — this repo
// has neither, and this doesn't need them.
//
// Run: npm run test:content

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const REPO = path.resolve(import.meta.dirname, "..");
const VALIDATOR = path.join(REPO, "scripts/validate-content.mjs");
const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), "neh-content-test-"));

const read = (dir, f) => JSON.parse(fs.readFileSync(path.join(SANDBOX, "content", dir, f), "utf8"));
const write = (dir, f, data) =>
  fs.writeFileSync(path.join(SANDBOX, "content", dir, f), JSON.stringify(data, null, 2));
const writeRaw = (rel, body) => {
  fs.mkdirSync(path.dirname(path.join(SANDBOX, rel)), { recursive: true });
  fs.writeFileSync(path.join(SANDBOX, rel), body);
};

const ORG = ["organizations", "agrarian-trust.json"];
const EVENT = ["events", "worker-coop-conference-2026.json"];
const FORUM = ["forums", "usfwc-worker-coop-slack.json"];
const PERSON = ["people", "ann-pettifor.json"];

const withResearch = (extra) => ({
  checkedAt: "2026-09-08",
  events: "NONE_FOUND",
  forums: "NONE_FOUND",
  sourcesChecked: ["https://www.agrariantrust.org/"],
  ...extra,
});

function reset() {
  fs.rmSync(path.join(SANDBOX, "content"), { recursive: true, force: true });
  fs.cpSync(path.join(REPO, "content"), path.join(SANDBOX, "content"), { recursive: true });
}

// Both streams, whatever the exit code: warnings go to stderr on a passing run.
function run() {
  const r = spawnSync("node", [VALIDATOR], { cwd: SANDBOX, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}

// A well-formed measurement of the person's first link; `over` breaks one field.
const postingCheck = (person, over = {}) => ({
  checkedAt: "2026-12-01",
  results: [{ platform: "BLUESKY", url: person.links[0].url, sampled: 100, onTopic: 30, from: "2026-08-01", to: "2026-11-30", ...over }],
});

const mutate = (target, change) => () => {
  const record = read(...target);
  change(record);
  write(...target, record);
};

/** [name, mutation, expected exit code, expected text in output] */
const cases = [
  ["baseline: untouched content passes", () => {}, 0, null],

  // Provenance — CLAUDE.md's hard rules.
  ["removed verified flag reappears", mutate(ORG, (o) => { o.verified = false; }), 1, "was removed"],
  ["invalid sourceType", mutate(ORG, (o) => { o.sourceType = "SCRAPED"; }), 1, "sourceType"],

  // The four "nothing validates this" gaps named in content/README.md.
  ["slug disagrees with filename", mutate(ORG, (o) => { o.slug = "agrarian-trust-typo"; }), 1, "filename says"],
  ["orphaned organizationSlugs reference", mutate(EVENT, (e) => { e.organizationSlugs = ["does-not-exist"]; }), 1, "not an organization"],
  ["shouty tag", mutate(ORG, (o) => { o.tags = ["Land Access"]; }), 1, "hyphen-separated"],
  ["markdown file that would never render", () => writeRaw("content/organizations/ghost-org.md", "# nope"), 1, "never render"],

  // Geography is a filter, not a folder.
  ["COUNTRY without countryCode", mutate(ORG, (o) => { o.geoScope = "COUNTRY"; }), 1, "countryCode"],
  ["countryCode on a US record", mutate(ORG, (o) => { o.countryCode = "US"; }), 1, "only meaningful"],

  // Shape.
  ["malformed JSON", () => writeRaw("content/organizations/agrarian-trust.json", "{ not json"), 1, "invalid JSON"],
  ["endAt before startAt", mutate(EVENT, (e) => { e.endAt = "2026-09-01"; }), 1, "before `startAt`"],
  ["impossible calendar date", mutate(EVENT, (e) => { e.startAt = "2026-02-31"; }), 1, "startAt"],
  // Recurring events. 2026-10-13 is the second Tuesday of October 2026.
  ["recurrence with no schedule", mutate(EVENT, (e) => { e.recurrence = { confirmedAt: "2026-09-01" }; }), 1, "recurrence.schedule"],
  ["recurrence with no confirmedAt", mutate(EVENT, (e) => { e.recurrence = { schedule: "Monthly" }; }), 1, "confirmedAt"],
  ["recurrence startAt off its rule", mutate(EVENT, (e) => {
    e.startAt = "2026-10-14"; delete e.endAt;
    e.recurrence = { schedule: "Second Tuesday", confirmedAt: "2026-09-01", rule: { frequency: "MONTHLY", weekday: "TU", weekOfMonth: 2 } };
  }), 1, "isn't a date"],
  ["unsupported recurrence frequency", mutate(EVENT, (e) => {
    e.recurrence = { schedule: "Daily", confirmedAt: "2026-09-01", rule: { frequency: "DAILY", weekday: "TU" } };
  }), 1, "WEEKLY or MONTHLY"],
  ["time with a 12-hour start", mutate(EVENT, (e) => { e.time = { start: "6pm", timeZone: "America/New_York" }; }), 1, "time.start"],
  ["time ending before it starts", mutate(EVENT, (e) => { e.time = { start: "18:00", end: "17:00", timeZone: "America/New_York" }; }), 1, "after `time.start`"],
  ["time with an abbreviation for a timezone", mutate(EVENT, (e) => { e.time = { start: "18:00", timeZone: "EST" }; }), 1, "IANA timezone"],
  ["valid time passes", mutate(EVENT, (e) => { e.time = { start: "09:00", end: "17:30", timeZone: "America/New_York" }; }), 0, null],
  ["UTC time passes", mutate(EVENT, (e) => { e.time = { start: "17:00", end: "18:30", timeZone: "UTC" }; }), 0, null],
  ["valid monthly recurrence passes", mutate(EVENT, (e) => {
    e.startAt = "2026-10-13"; delete e.endAt;
    e.recurrence = { schedule: "Second Tuesday of every month, 6pm CT", confirmedAt: "2026-09-01", rule: { frequency: "MONTHLY", weekday: "TU", weekOfMonth: 2 } };
  }), 0, null],
  ["valid last-weekday recurrence passes", mutate(EVENT, (e) => {
    e.startAt = "2026-10-29"; delete e.endAt;
    e.recurrence = { schedule: "Last Thursday", confirmedAt: "2026-09-01", rule: { frequency: "MONTHLY", weekday: "TH", weekOfMonth: -1 } };
  }), 0, null],
  // Post-event outcomes. EVENT is the 2026-09-25–26 conference.
  ["outcome checked before the event ended", mutate(EVENT, (e) => { e.outcome = { checkedAt: "2026-09-25", status: "HAPPENED" }; }), 1, "before the event ended"],
  ["CANCELLED outcome with no notes", mutate(EVENT, (e) => { e.outcome = { checkedAt: "2026-10-01", status: "CANCELLED" }; }), 1, "how that was determined"],
  ["outcome link with an unknown kind", mutate(EVENT, (e) => {
    e.outcome = { checkedAt: "2026-10-01", status: "HAPPENED", links: [{ url: "https://example.org/v", kind: "VIDEO" }] };
  }), 1, "kind must be one of"],
  ["outcome on an open-ended recurring event", mutate(EVENT, (e) => {
    e.startAt = "2026-09-01"; delete e.endAt;
    e.recurrence = { schedule: "Weekly", confirmedAt: "2026-09-01" };
    e.outcome = { checkedAt: "2026-10-01", status: "HAPPENED" };
  }), 1, "open-ended recurring"],
  ["valid outcome with links passes", mutate(EVENT, (e) => {
    e.archivedUrl = "https://web.archive.org/web/2026/https://www.conference.coop/home/";
    e.outcome = { checkedAt: "2026-10-01", status: "HAPPENED", links: [{ url: "https://example.org/recap", kind: "RECAP" }] };
  }), 0, null],
  ["invalid forum platform", mutate(FORUM, (f) => { f.platform = "TELEGRAM"; }), 1, "platform"],

  // The research block — the checked-vs-never-checked distinction itself.
  ["research claims ADDED with nothing referencing the org", mutate(ORG, (o) => { o.research = withResearch({ events: "ADDED" }); }), 1, "says ADDED but no event"],
  ["research claims NONE_FOUND while a forum exists", () => {
    const o = read("organizations", "us-federation-of-worker-cooperatives.json");
    o.research = withResearch({ events: "ADDED", sourcesChecked: ["https://www.usworker.coop/"] });
    write("organizations", "us-federation-of-worker-cooperatives.json", o);
  }, 1, "says NONE_FOUND but"],
  ["FOUND_NOT_REPRESENTABLE without saying what", mutate(ORG, (o) => { o.research = withResearch({ events: "FOUND_NOT_REPRESENTABLE" }); }), 1, "silently lost"],
  ["research with no sources", mutate(ORG, (o) => { o.research = withResearch({ sourcesChecked: [] }); }), 1, "auditable"],
  ["research dated in the future", mutate(ORG, (o) => { o.research = withResearch({ checkedAt: "2099-01-01" }); }), 1, "in the future"],
  ["valid research block passes", mutate(ORG, (o) => { o.research = withResearch({}); }), 0, null],

  // People: links are the point of the record, so their shape is checked.
  ["person with a verified flag", mutate(PERSON, (p) => { p.verified = true; }), 1, "was removed"],
  ["person with no sourceType", mutate(PERSON, (p) => { delete p.sourceType; }), 1, "sourceType"],
  ["person with links missing", mutate(PERSON, (p) => { delete p.links; }), 1, "use [] when no channel"],
  ["person link on an unknown platform", mutate(PERSON, (p) => { p.links[0].platform = "MYSPACE"; }), 1, "platform must be one of"],
  ["person link filed under the wrong platform", mutate(PERSON, (p) => { p.links[0].platform = "SUBSTACK"; }), 1, "filed as SUBSTACK but points at bsky.app"],
  ["person with a duplicated link", mutate(PERSON, (p) => { p.links.push({ ...p.links[0] }); }), 1, "duplicates an earlier link"],
  ["person with an orphaned organizationSlugs", mutate(PERSON, (p) => { p.organizationSlugs = ["prime-economics"]; }), 1, "not an organization"],
  ["person checkedAt in the future", mutate(PERSON, (p) => { p.checkedAt = "2099-01-01"; }), 1, "in the future"],
  ["person with stale links warns", mutate(PERSON, (p) => { p.checkedAt = "2020-01-01"; }), 0, "re-check them"],
  ["person with no channels found passes", mutate(PERSON, (p) => { p.links = []; delete p.postingCheck; }), 0, null],
  ["postingCheck left behind when its link is removed", mutate(PERSON, (p) => { p.links = []; }), 1, "isn't one of this record's links"],
  ["person tag drifting from an org tag", mutate(PERSON, (p) => { p.tags = ["worker-cooperative"]; }), 0, "near-duplicate"],
  ["person with a valid postingCheck passes", mutate(PERSON, (p) => { p.postingCheck = postingCheck(p); }), 0, null],
  ["postingCheck for a link the person doesn't have", mutate(PERSON, (p) => { p.postingCheck = postingCheck(p, { url: "https://bsky.app/profile/someone-else.bsky.social" }); }), 1, "isn't one of this record's links"],
  ["postingCheck with more on-topic posts than sampled", mutate(PERSON, (p) => { p.postingCheck = postingCheck(p, { onTopic: 120 }); }), 1, "more than `sampled`"],
  ["postingCheck on an unmeasurable platform", mutate(PERSON, (p) => { p.postingCheck = postingCheck(p, { platform: "LINKEDIN" }); }), 1, "platform must be one of"],
  ["postingCheck with dates out of order", mutate(PERSON, (p) => { p.postingCheck = postingCheck(p, { from: "2026-11-01", to: "2026-10-01" }); }), 1, "from is after .to"],
  ["postingCheck with no results", mutate(PERSON, (p) => { p.postingCheck = { checkedAt: "2026-12-01", results: [] }; }), 1, "remove `postingCheck`"],
  ["organization with a valid link and postingCheck passes", mutate(ORG, (o) => { o.links = [{ platform: "BLUESKY", url: "https://bsky.app/profile/example.bsky.social" }]; o.postingCheck = postingCheck(o); }), 0, null],
  ["organization link filed under the wrong platform", mutate(ORG, (o) => { o.links = [{ platform: "X", url: "https://bsky.app/profile/example.bsky.social" }]; }), 1, "filed as X but points at bsky.app"],
  ["organization postingCheck without links", mutate(ORG, (o) => { delete o.links; o.postingCheck = { checkedAt: "2026-12-01", results: [] }; }), 1, "without `links`"],
  ["organization postingCheck for a link it doesn't have", mutate(ORG, (o) => { o.links = [{ platform: "BLUESKY", url: "https://bsky.app/profile/example.bsky.social" }]; o.postingCheck = postingCheck(o, { url: "https://bsky.app/profile/other.bsky.social" }); }), 1, "isn't one of this record's links"],
  ["postingCheck on a deceased person", mutate(PERSON, (p) => { p.deceased = true; p.postingCheck = postingCheck(p); }), 1, "nothing to follow"],

  // DATA_MODEL.md: an AI episode must never ship without a disclosure.
  ["AI podcast episode with no disclosure", () => writeRaw("content/podcast/ep1.json", JSON.stringify({
    slug: "ep1", title: "Ep 1", description: "d", audioUrl: "https://example.com/1.mp3", aiGenerated: true,
  })), 1, "aiDisclosure"],
  ["AI podcast episode with a disclosure passes", () => writeRaw("content/podcast/ep1.json", JSON.stringify({
    slug: "ep1", title: "Ep 1", description: "d", audioUrl: "https://example.com/1.mp3", aiGenerated: true,
    aiDisclosure: "This episode was generated by AI.",
  })), 0, null],
];

let pass = 0;
const failures = [];
for (const [name, apply, expectedCode, expectedText] of cases) {
  reset();
  apply();
  const { code, out } = run();
  if (code === expectedCode && (expectedText === null || out.includes(expectedText))) {
    console.log(`  PASS  ${name}`);
    pass++;
  } else {
    console.log(`  FAIL  ${name}`);
    console.log(`        expected exit ${expectedCode}${expectedText ? ` containing "${expectedText}"` : ""}, got exit ${code}`);
    console.log(`        ${out.trim().split("\n").join("\n        ")}`);
    failures.push(name);
  }
}

fs.rmSync(SANDBOX, { recursive: true, force: true });
console.log(`\n${pass} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
