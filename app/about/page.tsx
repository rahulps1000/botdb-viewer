import { ArrowDownIcon, ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import { Fragment } from "react";
import { Article, Section } from "@/components/article";
import { TextLink } from "@/components/text-link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DESCRIPTION, INDEPENDENCE_NOTICE, REPOSITORY_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Why BotDB Viewer exists, how it works, what it stores and what its limits are.",
};

const STEPS = [
  ["Your browser", "Holds the token in memory and shows the rows"],
  ["This site's server", "Checks each request and allows only reading"],
  ["Telegram", "Runs the query on your bot's database"],
];

const STORED = [
  ["Access token", "No", "It stays in the page's memory and passes through the server with each request."],
  ["Table names, rows, searches and SQL", "No", "They pass through the server and appear in your browser."],
  ["Light or dark theme", "In your browser", "Your choice is saved on your device so the site can remember it."],
  ["CSV files", "On your device", "Your browser creates the file. Exporting doesn't send anything to the server."],
  ["Basic request logs", "By Vercel", "The hosting company records details such as the time and page address."],
];

export default function AboutPage() {
  return (
    <Article title="About BotDB Viewer" intro={DESCRIPTION}>
      <Section id="why" title="Why it exists">
        <p>
          Telegram Serverless gives every bot its own database, but looking inside it usually means writing code or using a
          command line. BotDB Viewer shows the tables and rows in a browser, so you can check what your bot has saved.
        </p>
      </Section>

      <Section id="how-it-works" title="How it works">
        <figure>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-stretch">
            {STEPS.map(([name, role], index) => (
              <Fragment key={name}>
                {index > 0 && (
                  <span aria-hidden className="shrink-0 self-center text-highlight">
                    <ArrowDownIcon className="size-5 sm:hidden" />
                    <ArrowRightIcon className="size-5 max-sm:hidden" />
                  </span>
                )}
                <div className="w-full flex-1 rounded-lg border bg-card p-4 text-center">
                  <p className="font-medium">{name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{role}</p>
                </div>
              </Fragment>
            ))}
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Each request goes from left to right, or top to bottom on a phone. The rows come back the same way.
          </figcaption>
        </figure>
        <p>
          The server is needed because Telegram doesn&apos;t accept these requests directly from a web page. It sends one
          small, fixed program that runs the reading query. That program is never added to your bot.
        </p>
      </Section>

      <Section id="stored" title="What is and isn't stored">
        <Table className="text-base">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">What</TableHead>
              <TableHead scope="col">Stored?</TableHead>
              <TableHead scope="col" className="max-sm:hidden">
                Details
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {STORED.map(([what, stored, details]) => (
              <TableRow key={what}>
                <TableHead scope="row" className="h-auto py-3 align-top whitespace-normal">
                  {what}
                  <span className="mt-1 block font-normal text-muted-foreground sm:hidden">{details}</span>
                </TableHead>
                <TableCell className="py-3 align-top whitespace-normal">{stored}</TableCell>
                <TableCell className="py-3 align-top whitespace-normal text-muted-foreground max-sm:hidden">
                  {details}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p>
          The site sets no cookies and has no accounts, ads or analytics. Read more on the{" "}
          <TextLink href="/privacy">Privacy page</TextLink>.
        </p>
      </Section>

      <Section id="limits" title="Limits">
        <ul>
          <li>It only reads. You can&apos;t add, edit or delete anything.</li>
          <li>It uses a part of Telegram that has no public documentation, worked out from Telegram&apos;s own command-line tool.</li>
          <li>It may stop working if Telegram changes that part.</li>
        </ul>
      </Section>

      <Section id="open-source" title="Open source">
        <p>BotDB Viewer is free to use, change and host yourself under the MIT License.</p>
        <ul>
          <li>
            <TextLink href={REPOSITORY_URL}>Source code</TextLink>
          </li>
          <li>
            <TextLink href={`${REPOSITORY_URL}/blob/main/LICENSE`}>License</TextLink>
          </li>
          <li>
            <TextLink href={`${REPOSITORY_URL}/blob/main/CONTRIBUTING.md`}>How to contribute</TextLink>
          </li>
          <li>
            <TextLink href={`${REPOSITORY_URL}/blob/main/SECURITY.md`}>Report a security problem</TextLink>. Please do this
            privately, and never include a token.
          </li>
        </ul>
      </Section>

      <p className="border-t pt-6 text-muted-foreground">{INDEPENDENCE_NOTICE}</p>
    </Article>
  );
}
