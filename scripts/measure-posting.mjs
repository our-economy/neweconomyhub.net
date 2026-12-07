#!/usr/bin/env node
// Measures how much of each person's and organization's recent posting is about the solidarity
// economy, on the platforms whose posts can be read without logging in:
// Bluesky, Mastodon, and newsletters with an RSS feed (every Substack has
// one). X, LinkedIn and Threads can't be read this way, so they're never
// measured. See docs/DECISIONS.md (2026-12-07) for why this exists.
//
//   npm run measure:posting                     # every living person, every org with links
//   npm run measure:posting -- slug ...         # just these records
//   node scripts/measure-posting.mjs --dry-run  # print, don't write
//
// It writes each record's `postingCheck` block. It never adds, removes or
// moves anyone by itself: whether a record is listed as posting about the
// movement is derived from these numbers by `postsAboutTheMovement()` in
// src/lib/posting.ts, so a reviewer sees the evidence in the diff.
//
// The topic test is a keyword match, which is crude: it misses a post that
// only names a particular co-op, and it can match a passing mention. Treat
// the numbers as a screen, and read the posts of anyone near the line.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// Co-ops, the solidarity and social economy, the commons, mutual aid, and
// community and democratic ownership. Deliberately narrower than "new
// economy": degrowth and macroeconomics are left out, because the point is
// to find people who post about the movement, not about the economy.
const TOPIC_PATTERNS = [
  /\bco-?ops?\b/i,
  /\bco-?operatives?\b/i,
  /\bcooperativ(?:e|es|ism|ismo|a|as|o|os)\b/i,
  /\bcoop[ée]rativ/i,
  /\bgenossenschaft/i,
  /\bkooperatib/i,
  /solidarity econom/i,
  /\bsocial (?:and solidarity )?econom/i,
  /econom[ií]as? (?:social|solidaria|popular)/i,
  /economia solid[aá]ria/i,
  /[ée]conomie (?:sociale|solidaire)/i,
  /mutual aid/i,
  /worker[- ]own|worker ownership|employee[- ]own/i,
  /\besops?\b/i,
  /(?<!house of )\bcommons\b/i,
  /\bcommoning\b/i,
  /land trusts?\b/i,
  /community wealth/i,
  /community[- ]owned|community ownership/i,
  /economic democracy|democratic (?:econom|ownership)/i,
  /credit unions?\b/i,
  /public bank/i,
  /participatory budget/i,
  /steward[- ]ownership/i,
  /non-?extractive/i,
  /new economy/i,
  /time ?banks?\b/i,
  // Camel-case hashtags, which the word-boundary patterns above miss:
  // #WorkerCoops, #SocialSolidarityEconomy, #CommunityOwned.
  /#\w*(?:co-?ops?(?:\b|day)|cooperativ|coop[ée]rativ|solidarityeconom|socialeconom|econom[ií]asocial|mutualaid|workerown|employeeown|commons\b|communityown|communitywealth|landtrust|creditunion|publicbank)/i,
];

export function isOnTopic(text) {
  return TOPIC_PATTERNS.some((re) => re.test(text));
}

const SAMPLE = { BLUESKY: 100, MASTODON: 80 };
const UA = { "User-Agent": "neweconomyhub-posting-check" };

async function getJson(url) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

const stripTags = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"');

// Each reader returns the posts a follower would see — their own posts and
// what they repost or boost, but not replies — as {date, text}.

async function readBluesky(url) {
  const actor = url.replace(/\/+$/, "").split("/profile/")[1];
  const posts = [];
  let cursor;
  while (posts.length < SAMPLE.BLUESKY) {
    const q = new URLSearchParams({ actor, limit: "100", filter: "posts_no_replies" });
    if (cursor) q.set("cursor", cursor);
    const d = await getJson(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?${q}`);
    for (const item of d.feed) {
      const r = item.post.record ?? {};
      const embed = item.post.embed?.external ?? item.post.embed?.media?.external;
      const quoted = item.post.embed?.record?.value?.text ?? "";
      posts.push({
        date: (item.reason?.indexedAt ?? r.createdAt ?? "").slice(0, 10),
        text: [r.text, embed?.title, embed?.description, quoted].filter(Boolean).join(" "),
      });
    }
    cursor = d.cursor;
    if (!cursor || d.feed.length === 0) break;
  }
  return posts.slice(0, SAMPLE.BLUESKY);
}

async function readMastodon(url) {
  const m = url.match(/^https:\/\/([^/]+)\/@([^/@]+)\/?$/);
  if (!m) throw new Error(`not a Mastodon profile URL: ${url}`);
  const [, host, user] = m;
  const acct = await getJson(`https://${host}/api/v1/accounts/lookup?acct=${user}`);
  const posts = [];
  let maxId;
  while (posts.length < SAMPLE.MASTODON) {
    const q = new URLSearchParams({ limit: "40", exclude_replies: "true" });
    if (maxId) q.set("max_id", maxId);
    const page = await getJson(`https://${host}/api/v1/accounts/${acct.id}/statuses?${q}`);
    if (page.length === 0) break;
    for (const s of page) {
      const src = s.reblog ?? s;
      posts.push({
        date: s.created_at.slice(0, 10),
        text: stripTags(src.content ?? "") + " " + (src.card?.title ?? "") + " " + (src.card?.description ?? ""),
      });
    }
    maxId = page.at(-1).id;
  }
  return posts.slice(0, SAMPLE.MASTODON);
}

async function readFeed(url) {
  const res = await fetch(url.replace(/\/+$/, "") + "/feed", { headers: UA });
  if (!res.ok) throw new Error(`${res.status} feed`);
  const xml = await res.text();
  const items = xml.split(/<item[\s>]/).slice(1);
  if (items.length === 0) throw new Error("no RSS items");
  const field = (item, tag) => {
    const m = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
    return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, "") : "";
  };
  return items.map((item) => ({
    date: new Date(field(item, "pubDate")).toISOString().slice(0, 10),
    // Title, subtitle and the opening of the post: a newsletter is long, and
    // scoring the whole body would count a passing mention as a topic.
    text: [field(item, "title"), field(item, "description"), stripTags(field(item, "content:encoded")).slice(0, 2000)].join(" "),
  }));
}

const READERS = { BLUESKY: readBluesky, MASTODON: readMastodon, SUBSTACK: readFeed, NEWSLETTER: readFeed };
export const MEASURABLE = Object.keys(READERS);

/** The posts a follower of this link would see, newest first. */
export function readPosts(link) {
  return READERS[link.platform](link.url);
}

/** Measures one link; returns a postingCheck result, or null if unreadable. */
export async function measureLink(link) {
  if (!READERS[link.platform]) return null;
  let posts;
  try {
    posts = await readPosts(link);
  } catch (err) {
    return { error: String(err.message ?? err).slice(0, 80) };
  }
  if (posts.length === 0) return null;
  const dates = posts.map((p) => p.date).filter(Boolean).sort();
  return {
    platform: link.platform,
    url: link.url,
    sampled: posts.length,
    onTopic: posts.filter((p) => isOnTopic(p.text)).length,
    from: dates[0],
    to: dates.at(-1),
  };
}

// Serializes a record the way its file already lays it out: a string array
// the file kept on one line (organizations write `"tags": ["a", "b"]`)
// stays on one line, so a rewrite only shows the fields that changed.
export function formatLike(record, original) {
  const inline = new Set(
    [...original.matchAll(/"(\w+)": \[(?:"[^"\n]*"(?:, )?)*\]/g)].map((m) => m[1]),
  );
  return (
    JSON.stringify(record, null, 2).replace(
      /^( *)"(\w+)": \[\n((?: *"[^"\n]*",?\n)*) *\]/gm,
      (whole, indent, key, items) =>
        inline.has(key)
          ? `${indent}"${key}": [${items.trim().split(/,?\n\s*/).join(", ")}]`
          : whole,
    ) + "\n"
  );
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const only = new Set(args.filter((a) => !a.startsWith("--")));
  const today = new Date().toISOString().slice(0, 10);
  const files = ["people", "organizations"].flatMap((d) => {
    const dir = join(process.cwd(), "content", d);
    return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => join(dir, f));
  });

  for (const path of files) {
    const original = readFileSync(path, "utf8");
    const person = JSON.parse(original);
    if (person.deceased || (only.size > 0 && !only.has(person.slug))) continue;
    if (!Array.isArray(person.links)) continue; // an organization nobody has found accounts for
    const results = [];
    for (const link of person.links.filter((l) => MEASURABLE.includes(l.platform))) {
      const r = await measureLink(link);
      if (r?.error) console.error(`  ${person.slug}: ${link.url}: ${r.error}`);
      else if (r) results.push(r);
    }
    for (const r of results) {
      console.log(
        `${person.slug.padEnd(28)} ${r.platform.padEnd(10)} ${String(r.onTopic).padStart(3)}/${String(r.sampled).padEnd(3)} ${r.from} → ${r.to}`,
      );
    }
    if (dryRun) continue;
    // Leave every other field where it is; postingCheck goes right after links.
    const out = {};
    for (const [key, value] of Object.entries(person)) {
      if (key === "postingCheck") continue;
      out[key] = value;
      if (key === "links" && results.length > 0) out.postingCheck = { checkedAt: today, results };
    }
    writeFileSync(path, formatLike(out, original));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
