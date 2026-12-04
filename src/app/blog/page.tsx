import type { Metadata } from "next";

export const metadata: Metadata = { title: "Blog" };

export default function BlogPage() {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-16">
      <h1 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
        Blog
      </h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        Coming soon: short, human-written posts about specific communities and
        projects in this space.
      </p>
    </div>
  );
}
