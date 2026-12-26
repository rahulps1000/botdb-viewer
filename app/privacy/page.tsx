import type { Metadata } from "next";
import { Article, Section } from "@/components/article";
import { TextLink } from "@/components/text-link";
import { REPOSITORY_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What passes through BotDB Viewer's server, what is never stored, and what the hosting company logs.",
};

export default function PrivacyPage() {
  return (
    <Article
      title="Privacy"
      intro="Your token and data pass through this site's server so it can reach Telegram. The site doesn't save them."
    >
      <Section id="passes-through" title="What passes through the server">
        <p>When you connect a bot, these go from your browser to this site&apos;s server, and on to Telegram:</p>
        <ul>
          <li>Your Serverless access token</li>
          <li>The table you open, and any search, sorting or SQL query you use</li>
        </ul>
        <p>
          The server is needed because Telegram doesn&apos;t accept these requests straight from a browser. It also makes
          sure that each request only reads data.
        </p>
        <p>
          Telegram sends back your bot&apos;s table names and rows, which pass through the server to your browser. If your
          bot stores personal details about its users, those pass through too.
        </p>
        <p>The demo uses sample data that&apos;s built into the page. It sends none of this.</p>
      </Section>

      <Section id="never-stored" title="What this site never stores">
        <ul>
          <li>Your access token</li>
          <li>Your bot&apos;s tables and rows</li>
          <li>Your searches and SQL queries</li>
        </ul>
        <p>
          The site doesn&apos;t write these to a database, a file or its logs. Your browser keeps the token in memory only
          until you disconnect, refresh or close the page.
        </p>
      </Section>

      <Section id="on-your-device" title="What stays on your device">
        <p>
          Your browser saves your light or dark theme choice. The site sets no cookies. If you export a CSV file, it&apos;s
          saved on your device and you decide what happens to it.
        </p>
      </Section>

      <Section id="logs" title="What the hosting company logs">
        <p>
          The site runs on Vercel, which keeps basic logs of requests to keep the service working and safe. They can include
          the time, the page address, whether the request worked, your IP address and your browser type. The site never puts
          your token, searches or data in a page address. Vercel handles these logs under its own{" "}
          <TextLink href="https://vercel.com/legal/privacy-policy">privacy policy</TextLink>.
        </p>
      </Section>

      <Section id="others" title="Telegram and other services">
        <p>
          Telegram handles the requests it receives under its own{" "}
          <TextLink href="https://telegram.org/privacy">privacy policy</TextLink>. The site has no analytics, ads or scripts
          from other companies.
        </p>
      </Section>

      <Section id="other-copies" title="Other copies of this site">
        <p>
          Anyone can host their own copy of BotDB Viewer, and may change how it works. This page covers only this one. You can
          check the <TextLink href={REPOSITORY_URL}>source code</TextLink> or{" "}
          <TextLink href={`${REPOSITORY_URL}#self-hosting`}>host it yourself</TextLink>.
        </p>
      </Section>
    </Article>
  );
}
