"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { REPOSITORY_URL, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

const LINKS = [
  ["/", "Connect"],
  ["/how-to-use", "How to use"],
  ["/about", "About"],
  [REPOSITORY_URL, "GitHub"],
];

function NavLinks({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  return LINKS.map(([href, label]) => (
    <Link
      key={href}
      href={href}
      onClick={onNavigate}
      aria-current={pathname === href ? "page" : undefined}
      className={cn(
        "flex items-center rounded-lg px-3 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:font-medium aria-[current=page]:text-foreground",
        className,
      )}
    >
      {label}
    </Link>
  ));
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <Link
        href="/"
        aria-label={`${SITE_NAME} home`}
        className="flex min-h-11 min-w-11 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG gains nothing from image optimization */}
        <img src="/logo/icon.svg" alt="" height={32} width={32} className="sm:hidden" />
        <Logo alt="" height={32} className="hidden sm:block" />
      </Link>
      <nav aria-label="Main" className="ml-auto hidden text-sm md:flex">
        <NavLinks className="h-9" />
      </nav>
      <div className="flex max-md:ml-auto">
        <ThemeSwitcher />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden">
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Menu</SheetTitle>
              <SheetDescription className="sr-only">Pages on this site</SheetDescription>
            </SheetHeader>
            <nav aria-label="Main" className="px-1 text-base">
              <NavLinks className="h-11" onNavigate={() => setOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
