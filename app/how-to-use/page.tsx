import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { Article, Section } from "@/components/article";
import { TextLink } from "@/components/text-link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PAGE_SIZE, SQL_ROW_LIMIT } from "@/lib/api";
import { REPOSITORY_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "How to use",
  description: "Get your Serverless access token, connect your bot, and browse, search, query and export its data.",
};

/** CSS shows the screenshot that matches the theme. */
function Screenshot({ name, alt }: { name: string; alt: string }) {
  const image = { width: 1800, height: 1080, sizes: "(min-width: 1024px) 45rem, 100vw" };
  return (
    <div className="overflow-hidden rounded-lg border">
      <Image src={`/screenshots/${name}-light.png`} alt={alt} {...image} className="dark:hidden" />
      <Image src={`/screenshots/${name}-dark.png`} alt={alt} {...image} className="hidden dark:block" />
    </div>
  );
}

function Example({ title, sql }: { title: string; sql: string }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <pre className="mt-2 rounded-lg bg-muted p-3 font-mono text-sm whitespace-pre-wrap">
        <code>{sql}</code>
      </pre>
    </div>
  );
}

const TROUBLES: [string, ReactNode][] = [
  [
    "Telegram rejected this token",
    "Copy the access token from @BotFather again, making sure you get all of it. Check that you chose the right bot and that Serverless is still switched on for it.",
  ],
  [
    "This looks like your bot's normal API token",
    "You pasted the token used for the Bot API, which starts with numbers. You need the one under Serverless, then CLI Access. It starts with “app”.",
  ],
  [
    "This database has no tables",
    "The bot is connected, but its database is empty. Add a table to the bot's schema, deploy it and apply the migration, then choose Refresh.",
  ],
  [
    "Telegram took too long",
    `Telegram gets 25 seconds to answer. Searching or sorting a very large table can take longer than that. Clear the search, or use a SQL query with a WHERE condition to ask for less.`,
  ],
  [
    "Telegram isn't answering",
    "Telegram's Serverless service may be down or busy. Wait a minute, then choose Try again. Your bot's data isn't affected.",
  ],
];

const QUESTIONS: [string, ReactNode][] = [
  [
    "Can it change my data?",
    <p key="a">
      No. The site only sends queries that read, and its server refuses anything else. The token itself is more powerful:
      it can change your bot&apos;s code, so treat it like a password and only use it on a site you trust.
    </p>,
  ],
  [
    "Is my token stored?",
    <p key="a">
      No. It stays in this page&apos;s memory and passes through this site&apos;s server each time it asks Telegram for
      data. The server doesn&apos;t save or log it. The <TextLink href="/privacy">Privacy page</TextLink> has the details.
    </p>,
  ],
  [
    "Why does my token go through a server?",
    <p key="a">
      Telegram blocks these requests when they come straight from a web page, so your browser can&apos;t contact it
      directly. This site&apos;s server passes each request on, and also makes sure it only reads. If you&apos;d rather not
      use this server, you can host the site yourself.
    </p>,
  ],
  [
    "Why do I paste it again after a refresh?",
    <p key="a">
      Refreshing or closing the page clears its memory, and the token with it. Saving the token would be more convenient,
      but someone else using your browser could then find it.
    </p>,
  ],
  [
    "Can I host it myself?",
    <p key="a">
      Yes. It&apos;s open source and needs no database or secret keys. Follow the{" "}
      <TextLink href={`${REPOSITORY_URL}#self-hosting`}>self-hosting guide</TextLink>. Your token then passes through your
      own copy instead of this one.
    </p>,
  ],
];

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "what-you-need",
    title: "What you need",
    body: (
      <>
        <p>
          You need a Telegram bot with{" "}
          <TextLink href="https://core.telegram.org/bots/serverless">Telegram Serverless</TextLink> switched on, and access
          to that bot in @BotFather. There&apos;s nothing to install.
        </p>
        <p>
          No bot yet? <TextLink href="/">Try the demo</TextLink> to look around with sample data.
        </p>
      </>
    ),
  },
  {
    id: "get-your-token",
    title: "Get your access token",
    body: (
      <>
        <ol>
          <li>
            In Telegram, open <TextLink href="https://t.me/BotFather">@BotFather</TextLink> and choose your bot.
          </li>
          <li>Open Serverless.</li>
          <li>Open CLI Access.</li>
          <li>Copy the Access token. It starts with “app”, then numbers and a colon.</li>
        </ol>
        <p>
          This is not your bot&apos;s normal API token. It can change your bot&apos;s code, so never post it in a chat, an
          issue or a screenshot.
        </p>
      </>
    ),
  },
  {
    id: "connect",
    title: "Connect",
    body: (
      <>
        <ol>
          <li>
            Open the <TextLink href="/">Connect page</TextLink>.
          </li>
          <li>Paste the token into Serverless access token.</li>
          <li>Choose Connect. Your first table opens.</li>
        </ol>
        <Screenshot name="connect" alt="The Connect page, with the token field, the Connect button and the Try the demo button" />
      </>
    ),
  },
  {
    id: "browse",
    title: "Browse, search and sort",
    body: (
      <>
        <ul>
          <li>Choose a table from the list. On a phone, open the list with the button beside the table&apos;s name.</li>
          <li>Rows come {PAGE_SIZE} at a time. Use Next and Previous to move between pages.</li>
          <li>Type in Search to find text in any column. It ignores upper and lower case for the letters A to Z.</li>
          <li>
            Choose a column&apos;s name to sort by it. Choose it again to reverse the order, and a third time to go back to
            the original order.
          </li>
          <li>Use Columns to hide the ones you don&apos;t need.</li>
          <li>Choose Refresh to load the newest data.</li>
        </ul>
        <p>
          Values appear exactly as the database stores them. Yes and no are often 1 and 0, and dates are often long numbers.
        </p>
        <Screenshot
          name="search-and-sort"
          alt="The orders table, searched for “lemon” and sorted by quantity, which has an arrow beside its name"
        />
      </>
    ),
  },
  {
    id: "view-a-row",
    title: "View a full row",
    body: (
      <p>
        Choose any row to see all its values, including hidden columns and text that&apos;s cut off in the table. Very long
        values are shortened to 2,000 characters, and files or other binary data show only their size.
      </p>
    ),
  },
  {
    id: "sql",
    title: "Run a SELECT query",
    body: (
      <>
        <p>
          Open the SQL tab, type a query and choose Run query. Only queries that read are allowed: SELECT, WITH and VALUES.
          You see up to {SQL_ROW_LIMIT} rows. Run one query at a time, and don&apos;t use a semicolon anywhere except at the
          end.
        </p>
        <p>These examples use tables named users and orders. Change the names to match your own.</p>
        <Example title="See the newest rows" sql={"SELECT *\nFROM users\nORDER BY id DESC\nLIMIT 20"} />
        <Example title="Count rows in groups" sql={"SELECT status, count(*) AS total\nFROM orders\nGROUP BY status"} />
        <Example
          title="Combine two tables"
          sql={"SELECT users.first_name, orders.item\nFROM orders\nJOIN users ON users.id = orders.user_id\nWHERE orders.price > 5"}
        />
      </>
    ),
  },
  {
    id: "export",
    title: "Export to CSV",
    body: (
      <>
        <p>
          Choose Export CSV to save the rows you&apos;re looking at. The file has the current page and the columns you
          haven&apos;t hidden, not the whole table.
        </p>
        <p>
          Text that starts with a sign such as = or + gets an apostrophe in front, so a spreadsheet shows it instead of
          running it as a formula.
        </p>
      </>
    ),
  },
  {
    id: "disconnect",
    title: "Disconnect",
    body: (
      <p>
        Choose Disconnect when you&apos;re done. This clears the token and data from the page. Refreshing or closing the page
        does the same.
      </p>
    ),
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    body: (
      <dl className="space-y-5">
        {TROUBLES.map(([problem, fix]) => (
          <div key={problem}>
            <dt className="font-medium">{problem}</dt>
            <dd className="mt-1 max-w-prose text-muted-foreground">{fix}</dd>
          </div>
        ))}
      </dl>
    ),
  },
  {
    id: "faq",
    title: "Common questions",
    body: (
      <Accordion type="multiple">
        {QUESTIONS.map(([question, answer]) => (
          <AccordionItem key={question} value={question}>
            <AccordionTrigger className="py-3 text-base">{question}</AccordionTrigger>
            <AccordionContent className="text-base text-muted-foreground">{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    ),
  },
];

export default function HowToUsePage() {
  return (
    <Article
      title="How to use BotDB Viewer"
      intro="Connect your bot, then browse its data. It takes about a minute."
      contents={SECTIONS}
    >
      {SECTIONS.map(({ id, title, body }) => (
        <Section key={id} id={id} title={title}>
          {body}
        </Section>
      ))}
    </Article>
  );
}
