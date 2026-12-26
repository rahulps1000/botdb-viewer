import Link from "next/link";
import { INDEPENDENCE_NOTICE, REPOSITORY_URL } from "@/lib/site";

const LINKS = [
  ["/about", "About"],
  ["/privacy", "Privacy"],
  [REPOSITORY_URL, "Source code"],
];

export function SiteFooter() {
  return (
    <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-6 border-t px-4 py-2 text-sm text-muted-foreground">
      <p className="py-2">{INDEPENDENCE_NOTICE}</p>
      <nav aria-label="Footer" className="-mx-2 flex flex-wrap">
        {LINKS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="flex h-11 items-center rounded-lg px-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
