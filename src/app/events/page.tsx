import type { Metadata } from "next";
import { NewTabHint } from "@/components/ContentMeta";
import Link from "next/link";
import { EventList } from "@/components/EventList";
import { PastEventList } from "@/components/PastEventList";
import { FEED_PATH, SITE_URL } from "@/lib/calendar";
import {
  getBuildDate,
  getEventCalendar,
  getOrganizationsBySlug,
  getPastEvents,
  getUpcomingEvents,
} from "@/lib/content";

// webcal:// is what makes calendar apps offer "subscribe" rather than a
// one-time import.
const FEED_WEBCAL = `${SITE_URL.replace(/^https:/, "webcal:")}${FEED_PATH}`;

export const metadata: Metadata = { title: "Events & meetings" };

export default function EventsPage() {
  const upcoming = getUpcomingEvents();
  const past = getPastEvents();
  const organizationsBySlug = getOrganizationsBySlug();

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
        Events & meetings
      </h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        Upcoming gatherings, especially ones with a low barrier to just show
        up.
      </p>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        Get every event in your calendar, updated as new ones are added:{" "}
        <a
          href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(FEED_WEBCAL)}`}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-zinc-700 dark:hover:text-zinc-200"
        >
          subscribe in Google Calendar<NewTabHint />
        </a>{" "}
        or{" "}
        <a href={FEED_WEBCAL} className="underline hover:text-zinc-700 dark:hover:text-zinc-200">
          in Apple Calendar / Outlook
        </a>
        .
      </p>

      {upcoming.length === 0 ? (
        <p className="mt-10 text-sm text-zinc-500 dark:text-zinc-400">
          Nothing coming up right now.
        </p>
      ) : (
        <EventList
          events={upcoming}
          calendar={getEventCalendar(upcoming)}
          organizationsBySlug={organizationsBySlug}
        />
      )}

      {past.length > 0 && (
        <section className="mt-16 border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Already happened
          </h2>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Kept as a record of what these organizations actually run.
          </p>
          <PastEventList events={past} />
        </section>
      )}

      {/* This site is statically exported, so "upcoming" is only as fresh as
          the last build — say so rather than letting a stalled rebuild quietly
          present old events as current. */}
      <p className="mt-16 text-xs text-zinc-500 dark:text-zinc-400">
        Dates checked {getBuildDate()}. The site rebuilds daily; if something
        here has passed,{" "}
        <Link href="/map" className="underline hover:text-zinc-600 dark:hover:text-zinc-400">
          check the organization
        </Link>{" "}
        directly.
      </p>
    </div>
  );
}
