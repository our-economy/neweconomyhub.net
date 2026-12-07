import { NewTabHint } from "@/components/ContentMeta";
import type { ChannelLink, ChannelPlatform, PostingCheck } from "@/lib/content-types";
import { isQuiet } from "@/lib/posting";

// Where a person or organization posts, and how much of it is about the
// movement. Shared by the "Who to follow" page and organization pages.

export const platformName: Record<ChannelPlatform, string> = {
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

function LinkPill({ link, name }: { link: ChannelLink; name: string }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer"
      className="rounded-md border border-zinc-300 px-2 py-0.5 text-sm text-zinc-700 hover:border-zinc-500 hover:text-zinc-950 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-zinc-50"
    >
      {/* Each card repeats the same platform names, so say whose it is. */}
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

export function ChannelLinks({ links, name }: { links: ChannelLink[]; name: string }) {
  if (links.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {links.map((link) => (
        <LinkPill key={link.url} link={link} name={name} />
      ))}
    </div>
  );
}

// The evidence behind where a record is listed: how many of its recent posts
// were about the movement, per platform that could be read.
export function PostingCheckLine({
  links,
  postingCheck: check,
}: {
  links: ChannelLink[];
  postingCheck?: PostingCheck;
}) {
  if (!check) {
    if (links.length === 0) return null;
    return (
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        Not measured: none of these platforms can be read without an account.
      </p>
    );
  }
  const labelFor = (url: string) => links.find((l) => l.url === url)?.label;
  return (
    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
      Recent posts about the movement (checked {check.checkedAt}):{" "}
      {check.results.map((r, i) => {
        const label = labelFor(r.url);
        return (
          <span key={r.url}>
            {i > 0 && "; "}
            {platformName[r.platform]}
            {label && ` (${label})`} {r.onTopic} of the last {r.sampled}
            {isQuiet(r, check.checkedAt) && `, last post ${r.to}`}
          </span>
        );
      })}
      .
    </p>
  );
}
