import { ConnectForm } from "@/components/connect-form";
import { Logo } from "@/components/logo";
import { TextLink } from "@/components/text-link";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { REPOSITORY_URL, SITE_NAME, TAGLINE } from "@/lib/site";

const LINKS = [
  ["/how-to-use", "How to use"],
  [REPOSITORY_URL, "Source code"],
  [`${REPOSITORY_URL}#self-hosting`, "Host it yourself"],
];

export default function ConnectPage() {
  return (
    <main
      id="content"
      className="mx-auto grid w-full max-w-5xl flex-1 content-center items-center gap-x-16 gap-y-8 px-4 py-8 lg:grid-cols-[1fr_26rem] lg:py-12"
    >
      <div>
        <Logo alt={SITE_NAME} height={48} />
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{TAGLINE}</h1>
        <p className="mt-4 max-w-prose text-lg text-muted-foreground">
          Browse the tables and rows of a Telegram Serverless bot in your browser, without being able to change them.
        </p>
      </div>

      <Card className="lg:row-span-2">
        <CardHeader>
          <h2 className="text-lg font-medium">Connect to your bot</h2>
        </CardHeader>
        <CardContent>
          <ConnectForm />
        </CardContent>
        <CardFooter className="text-muted-foreground">
          <p>
            Telegram doesn&apos;t accept these requests straight from a browser, so your token passes through this
            site&apos;s server. We don&apos;t save or log it. It can also change your bot&apos;s code, so only use it on
            a site you trust.
          </p>
        </CardFooter>
      </Card>

      <div>
        <h2 className="font-medium">Where to find your token</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted-foreground marker:text-foreground">
          <li>
            Open <TextLink href="https://t.me/BotFather">@BotFather</TextLink> in Telegram and choose your bot.
          </li>
          <li>Open Serverless, then CLI Access.</li>
          <li>Copy the Access token.</li>
        </ol>
        <nav aria-label="Learn more" className="mt-4 flex flex-wrap gap-x-6">
          {LINKS.map(([href, label]) => (
            <TextLink key={href} href={href} className="flex min-h-11 items-center">
              {label}
            </TextLink>
          ))}
        </nav>
      </div>
    </main>
  );
}
