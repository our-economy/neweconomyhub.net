"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/events", label: "Events" },
  { href: "/forums", label: "Forums" },
  { href: "/map", label: "Organizations" },
  { href: "/people", label: "Who to follow" },
  { href: "/blog", label: "Blog" },
];

// The site-wide header: a skip link for keyboard and screen reader users,
// then the menu. Without it every inner page was a dead end reachable only
// by the browser's Back button. A client component only to mark the current
// page (aria-current) from the URL; it still prerenders to static HTML.
export function SiteHeader() {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    // An organization's page lives under /organizations, but the menu
    // reaches organizations through the map.
    (href === "/map" && pathname.startsWith("/organizations/"));

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-zinc-900 focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-white dark:focus:bg-zinc-50 dark:focus:text-zinc-900"
      >
        Skip to main content
      </a>
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <nav
          aria-label="Site"
          className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-3 sm:px-10"
        >
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className="py-2 font-semibold text-zinc-950 dark:text-zinc-50"
          >
            New Economy Hub
          </Link>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isCurrent(href) ? "page" : undefined}
                  className="inline-block py-2 text-zinc-600 underline-offset-4 hover:text-zinc-950 hover:underline aria-[current=page]:font-medium aria-[current=page]:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 dark:aria-[current=page]:text-zinc-50"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
    </>
  );
}
