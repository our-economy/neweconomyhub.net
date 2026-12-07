"use client";

import Link from "next/link";
import { useState } from "react";
import { ChannelLinks, PostingCheckLine, platformName } from "@/components/Channels";
import {
  GeoFilterBar,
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
} from "@/lib/posting";
import type {
  ChannelPlatform,
  GeoScope,
  Organization,
  Person,
} from "@/lib/content-types";

// The "follow on" filter offers the social platforms; NEWSLETTER/WEBSITE/
// PODCAST are reading, not following, and are always shown on the card.
const FOLLOW_PLATFORMS: ChannelPlatform[] = [
  "BLUESKY",
  "MASTODON",
  "SUBSTACK",
  "X",
  "LINKEDIN",
  "YOUTUBE",
];

function Where({ geoScope, countryCode }: { geoScope: GeoScope; countryCode?: string }) {
  return (
    <span className="text-sm text-zinc-500 dark:text-zinc-400">
      {geoLabel[geoScope]}
      {geoScope === "COUNTRY" && countryCode ? ` (${countryCode})` : ""}
    </span>
  );
}

const cardClass =
  "scroll-mt-6 rounded-lg border border-zinc-200 bg-white p-5 target:border-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:target:border-zinc-400";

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
    <li id={person.slug} className={cardClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-medium text-zinc-950 dark:text-zinc-50">{person.name}</h3>
        <Where geoScope={person.geoScope} countryCode={person.countryCode} />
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
      <ChannelLinks links={person.links} name={person.name} />
      {!person.deceased && (
        <PostingCheckLine links={person.links} postingCheck={person.postingCheck} />
      )}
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

function OrganizationCard({
  org,
  activeTag,
  onTagClick,
}: {
  org: Organization;
  activeTag: string | null;
  onTagClick: (tag: string) => void;
}) {
  const links = org.links ?? [];
  return (
    <li id={`org-${org.slug}`} className={cardClass}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-medium text-zinc-950 dark:text-zinc-50">
          <Link href={`/organizations/${org.slug}`} className="hover:underline">
            {org.name}
          </Link>
        </h3>
        <Where geoScope={org.geoScope} countryCode={org.countryCode} />
      </div>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{org.description}</p>
      <ChannelLinks links={links} name={org.name} />
      <PostingCheckLine links={links} postingCheck={org.postingCheck} />
      <TagList tags={org.tags} activeTag={activeTag} onTagClick={onTagClick} />
      <ProvenanceNote sourceType={org.sourceType} />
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

const THE_BAR = `at least ${MIN_ON_TOPIC_SHARE * 100}% of recent posts on Bluesky, Mastodon or a newsletter were about co-ops, the solidarity and social economy, the commons, mutual aid, or community ownership, at least ${MIN_ON_TOPIC_PER_MONTH} a month, with a post in the last ${MAX_DAYS_SINCE_LAST_POST} days`;

/**
 * `organizations` is only the ones that meet the posting bar; the rest of
 * an organization's accounts are shown on its own page.
 */
export function FollowList({
  people,
  organizations,
  organizationsBySlug,
}: {
  people: Person[];
  organizations: Organization[];
  organizationsBySlug: Record<string, Organization>;
}) {
  const everyone: (Person | Organization)[] = [...people, ...organizations];
  const { filtered, tag, setTag, geo, setGeo, allTags, clear } =
    useContentFilters(everyone);
  const [platform, setPlatform] = useState<ChannelPlatform | null>(null);

  const shown = filtered.filter(
    (r) => platform === null || (r.links ?? []).some((l) => l.platform === platform),
  );
  const orgSet = new Set<Person | Organization>(organizations);
  const shownOrgs = shown.filter((r): r is Organization => orgSet.has(r));
  const shownPeople = shown.filter((r): r is Person => !orgSet.has(r));
  const toFollow = shownPeople.filter(postsAboutTheMovement);
  const rarely = shownPeople.filter((p) => !p.deceased && !postsAboutTheMovement(p));
  const toRead = shownPeople.filter((p) => p.deceased);

  const onTagClick = (t: string) => setTag(tag === t ? null : t);
  const card = (person: Person) => (
    <PersonCard
      key={person.slug}
      person={person}
      organizationsBySlug={organizationsBySlug}
      activeTag={tag}
      onTagClick={onTagClick}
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
        total={everyone.length}
        noun={["person or organization", "people and organizations"]}
      />

      {shown.length === 0 && (
        <p className="mt-10 text-sm text-zinc-500 dark:text-zinc-400">
          Nothing matches these filters.
        </p>
      )}
      {toFollow.length > 0 && (
        <Section
          title={`People who post about the movement (${toFollow.length})`}
          blurb={`Listed because ${THE_BAR}. The count is a keyword match, so treat it as a guide. X and LinkedIn can't be read without an account, so links there weren't measured.`}
        >
          {toFollow.map(card)}
        </Section>
      )}
      {shownOrgs.length > 0 && (
        <Section
          title={`Organizations and publications that post about the movement (${shownOrgs.length})`}
          blurb={`The same bar: ${THE_BAR}. Organizations post far more about the movement than most individuals do, so these are the best feeds for its news. Every organization's accounts, measured or not, are on its own page.`}
        >
          {shownOrgs.map((org) => (
            <OrganizationCard key={org.slug} org={org} activeTag={tag} onTagClick={onTagClick} />
          ))}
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
