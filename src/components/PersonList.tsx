"use client";

import { useState } from "react";
import {
  GeoFilterBar,
  NewTabHint,
  OrganizationLinks,
  ProvenanceNote,
  ResultCount,
  SkipToResults,
  TagList,
  TagMenu,
  geoLabel,
} from "@/components/ContentMeta";
import { useContentFilters } from "@/lib/useContentFilters";
import {
  MAX_DAYS_SINCE_LAST_POST,
  MIN_ON_TOPIC_PER_MONTH,
  MIN_ON_TOPIC_SHARE,
  postsAboutTheMovement,
} from "@/lib/people";
import type {
  Organization,
  Person,
  PersonLink,
  PersonLinkPlatform,
} from "@/lib/content-types";

const platformName: Record<PersonLinkPlatform, string> = {
  BLUESKY: "Bluesky",
  SUBSTACK: "Substack",
  NEWSLETTER: "Newsletter",
  LINKEDIN: "LinkedIn",
  X: "X",
  MASTODON: "Mastodon",
  YOUTUBE: "YouTube",
  INSTAGRAM: "Instagram",
  PODCAST: "Podcast",
  WEBSITE: "Website",
};

// The "follow on" filter offers the social platforms, in the order people
// most often asked for them; NEWSLETTER/WEBSITE/PODCAST are reading, not
// following, and are always shown on the card anyway.
const FOLLOW_PLATFORMS: PersonLinkPlatform[] = [
  "BLUESKY",
  "MASTODON",
  "SUBSTACK",
  "X",
  "LINKEDIN",
  "YOUTUBE",
];

const DAY = 86_400_000;

// The evidence behind the section a person is in: how many of their recent
// posts were about the movement, per platform that could be read.
function PostingCheckLine({ person }: { person: Person }) {
  if (person.deceased) return null;
  const check = person.postingCheck;
  if (!check) {
    if (person.links.length === 0) return null;
    return (
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        Not measured: none of these platforms can be read without an account.
      </p>
    );
  }
  const labelFor = (url: string) =>
    person.links.find((l) => l.url === url)?.label;
  return (
    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
      Recent posts about the movement (checked {check.checkedAt}):{" "}
      {check.results.map((r, i) => {
        const label = labelFor(r.url);
        const quiet =
          (Date.parse(check.checkedAt) - Date.parse(r.to)) / DAY >
          MAX_DAYS_SINCE_LAST_POST;
        return (
          <span key={r.url}>
            {i > 0 && "; "}
            {platformName[r.platform]}
            {label && ` (${label})`} {r.onTopic} of the last {r.sampled}
            {quiet && `, last post ${r.to}`}
          </span>
        );
      })}
      .
    </p>
  );
}

function LinkPill({ link, name }: { link: PersonLink; name: string }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer"
      className="rounded-md border border-zinc-300 px-2 py-0.5 text-sm text-zinc-700 hover:border-zinc-500 hover:text-zinc-950 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-zinc-50"
    >
      <span className="sr-only">{name} on </span>
      {platformName[link.platform]}
      {link.label && (
        <span className="text-zinc-500 dark:text-zinc-400"> · {link.label}</span>
      )}
      <span aria-hidden="true"> ↗</span>
      <NewTabHint />
    </a>
  );
}

function PersonCard({
  person,
  organizationsBySlug,
  activeTag,
  onTagClick,
}: {
  person: Person;
  organizationsBySlug: Record<string, Organization>;
  activeTag: string | null;
  onTagClick: (tag: string) => void;
}) {
  const orgs = (person.organizationSlugs ?? [])
    .map((slug) => organizationsBySlug[slug])
    .filter((org): org is Organization => org !== undefined);
  const affiliations = person.affiliations ?? [];

  return (
    <li
      id={person.slug}
      className="scroll-mt-6 rounded-lg border border-zinc-200 bg-white p-5 target:border-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:target:border-zinc-400"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-medium text-zinc-950 dark:text-zinc-50">{person.name}</h3>
        <span className="text-sm text-zinc-500 dark:text-zinc-400">
          {geoLabel[person.geoScope]}
          {person.geoScope === "COUNTRY" && person.countryCode
            ? ` (${person.countryCode})`
            : ""}
        </span>
      </div>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        {person.description}
      </p>
      {(orgs.length > 0 || affiliations.length > 0) && (
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {orgs.length > 0 && <OrganizationLinks organizations={orgs} />}
          {orgs.length > 0 && affiliations.length > 0 && "; "}
          {affiliations.join("; ")}
        </p>
      )}
      {person.links.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {person.links.map((link) => (
            <LinkPill key={link.url} link={link} name={person.name} />
          ))}
        </div>
      )}
      <PostingCheckLine person={person} />
      {person.note && (
        <p className="mt-2 text-xs italic text-zinc-500 dark:text-zinc-400">
          {person.note}
        </p>
      )}
      <TagList tags={person.tags} activeTag={activeTag} onTagClick={onTagClick} />
      <ProvenanceNote sourceType={person.sourceType} />
    </li>
  );
}

function Section({
  title,
  blurb,
  children,
}: {
  title: string;
  blurb: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </h2>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{blurb}</p>
      <ul className="mt-4 flex flex-col gap-4">{children}</ul>
    </section>
  );
}

export function PersonList({
  people,
  organizationsBySlug,
}: {
  people: Person[];
  organizationsBySlug: Record<string, Organization>;
}) {
  const { filtered, tag, setTag, geo, setGeo, allTags, clear } =
    useContentFilters(people);
  const [platform, setPlatform] = useState<PersonLinkPlatform | null>(null);

  const shown = filtered.filter(
    (p) => platform === null || p.links.some((l) => l.platform === platform),
  );
  const toFollow = shown.filter(postsAboutTheMovement);
  const rarely = shown.filter((p) => !p.deceased && !postsAboutTheMovement(p));
  const toRead = shown.filter((p) => p.deceased);

  const card = (person: Person) => (
    <PersonCard
      key={person.slug}
      person={person}
      organizationsBySlug={organizationsBySlug}
      activeTag={tag}
      onTagClick={(t) => setTag(tag === t ? null : t)}
    />
  );

  return (
    <div>
      <div className="mt-8 flex flex-col gap-3">
        <SkipToResults />
        <GeoFilterBar value={geo} onChange={setGeo} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-zinc-500 dark:text-zinc-400">On:</span>
          {FOLLOW_PLATFORMS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatform(platform === p ? null : p)}
              aria-pressed={platform === p}
              className={
                platform === p
                  ? "rounded-full bg-zinc-900 px-3 py-1 text-sm text-white dark:bg-zinc-50 dark:text-zinc-900"
                  : "rounded-full border border-zinc-300 px-3 py-1 text-sm text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600"
              }
            >
              {platformName[p]}
            </button>
          ))}
        </div>
        <TagMenu tags={allTags} activeTag={tag} onChange={setTag} />
        {(tag !== null || geo !== null || platform !== null) && (
          <button
            type="button"
            onClick={() => {
              clear();
              setPlatform(null);
            }}
            className="self-start py-1 text-xs text-zinc-500 underline hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            Clear filters
          </button>
        )}
      </div>

      <ResultCount
        shown={shown.length}
        total={people.length}
        noun={["person", "people"]}
      />

      {shown.length === 0 && (
        <p className="mt-10 text-sm text-zinc-500 dark:text-zinc-400">
          No people match these filters.
        </p>
      )}
      {toFollow.length > 0 && (
        <Section
          title={`Posts about the movement (${toFollow.length})`}
          blurb={`People whose recent posts are regularly about co-ops, the solidarity and social economy, the commons, mutual aid, or community ownership. On Bluesky, Mastodon or their newsletter, at least ${MIN_ON_TOPIC_SHARE * 100}% of their recent posts were on these topics, at least ${MIN_ON_TOPIC_PER_MONTH} a month, and they posted in the last ${MAX_DAYS_SINCE_LAST_POST} days. The count is a keyword match, so treat it as a guide. X and LinkedIn can't be read without an account, so links there weren't measured.`}
        >
          {toFollow.map(card)}
        </Section>
      )}
      {rarely.length > 0 && (
        <Section
          title={`Known for this work, rarely post about it (${rarely.length})`}
          blurb="Writers, researchers and organizers whose books, articles and organizations are worth reading, but whose recent posts are mostly about other things, who have gone quiet, or who post only where posts couldn't be measured. Follow them for their wider commentary, not for news of the movement."
        >
          {rarely.map(card)}
        </Section>
      )}
      {toRead.length > 0 && (
        <Section
          title={`Still worth reading (${toRead.length})`}
          blurb="People who have died but whose work is still widely read and cited. Nothing to follow; read them."
        >
          {toRead.map(card)}
        </Section>
      )}
    </div>
  );
}
