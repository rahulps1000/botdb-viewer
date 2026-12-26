import type { ReactNode } from "react";
import { TextLink } from "@/components/text-link";
import { cn } from "@/lib/utils";

type ArticleProps = {
  title: string;
  intro: ReactNode;
  /** Section ids and titles, for pages long enough to need a table of contents. */
  contents?: { id: string; title: string }[];
  children: ReactNode;
};

/** The shared layout of the text pages. */
export function Article({ title, intro, contents, children }: ArticleProps) {
  return (
    <main
      id="content"
      className={cn("mx-auto w-full px-4 py-8 sm:py-12", contents ? "max-w-5xl lg:grid lg:grid-cols-[1fr_15rem] lg:gap-x-16" : "max-w-3xl")}
    >
      <header className="lg:col-start-1">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
        <p className="mt-3 max-w-prose text-lg text-muted-foreground">{intro}</p>
      </header>
      {contents && (
        <nav aria-labelledby="contents" className="mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div className="lg:sticky lg:top-8">
            <h2 id="contents" className="font-medium">
              On this page
            </h2>
            <ol className="mt-2 list-decimal pl-5 text-sm marker:text-muted-foreground">
              {contents.map((section) => (
                <li key={section.id}>
                  <TextLink
                    href={`#${section.id}`}
                    className="flex min-h-8 items-center font-normal no-underline hover:underline max-md:min-h-11"
                  >
                    {section.title}
                  </TextLink>
                </li>
              ))}
            </ol>
          </div>
        </nav>
      )}
      <div className="mt-10 min-w-0 space-y-12 lg:col-start-1">{children}</div>
    </main>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-6 space-y-4 leading-relaxed [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_p]:max-w-prose [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"
    >
      <h2 id={`${id}-title`} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
