import type { Metadata } from "next";
import { FollowList } from "@/components/FollowList";
import { getOrganizations, getOrganizationsBySlug, getPeople } from "@/lib/content";
import { postsAboutTheMovement } from "@/lib/posting";

export const metadata: Metadata = { title: "Who to follow" };

export default function PeoplePage() {
  const people = getPeople();
  const organizationsBySlug = getOrganizationsBySlug();
  const organizations = getOrganizations().filter(postsAboutTheMovement);
  // Every record shares one check date today; show the oldest so the note
  // never overstates how fresh the links are once records diverge.
  const oldestCheck = people.map((p) => p.checkedAt).sort()[0];

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
        Who to follow
      </h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        People and organizations that post about co-ops and the solidarity
        economy often enough to be worth following week to week, then
        well-known names who mostly post about other things. Everyone is
        placed by measuring their recent posts, not by how well known they
        are. Unranked. Filter by topic, region, or the platform you use.
      </p>
      {oldestCheck && (
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Links last checked {oldestCheck} or later.
        </p>
      )}

      {people.length === 0 ? (
        <p className="mt-10 text-sm text-zinc-500 dark:text-zinc-400">
          No people yet.
        </p>
      ) : (
        <FollowList
          people={people}
          organizations={organizations}
          organizationsBySlug={organizationsBySlug}
        />
      )}
    </div>
  );
}
