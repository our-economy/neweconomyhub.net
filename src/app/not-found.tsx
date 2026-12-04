import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

// Replaces Next's default 404, which had no links at all: a dead end for
// anyone who can't (or doesn't think to) use the browser's Back button.
export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
        Page not found
      </h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        There&apos;s nothing at this address. It may have moved, or the link
        may have a typo.{" "}
        <Link href="/" className="underline hover:text-zinc-950 dark:hover:text-zinc-50">
          Go to the home page
        </Link>
        .
      </p>
    </div>
  );
}
