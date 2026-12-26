<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo/logo-dark-theme.svg">
    <img src="public/logo/logo-light-theme.svg" alt="BotDB Viewer" height="72">
  </picture>
</p>

<p align="center"><strong>See inside your Telegram bot's database.</strong></p>

BotDB Viewer is an open-source, read-only database viewer for [Telegram Serverless](https://core.telegram.org/bots/serverless) bots. Paste your bot's Serverless access token and browse its tables in your browser. There are no accounts, and nothing to install.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/screenshots/viewer-dark.png">
  <img src="public/screenshots/viewer-light.png" alt="The orders table open in BotDB Viewer, with sample data">
</picture>

<!-- Replace this line with the address of the live site after the first deployment. -->
> **Demo link to add:** the live site. Its **Try the demo** button works without a bot.

## What it does

- Lists your bot's tables and shows their rows, 50 at a time
- Searches every column, and sorts by any of them
- Shows a full row, and hides the columns you don't need
- Exports the rows on the page to CSV
- Runs your own `SELECT` queries, showing up to 200 rows
- Works on phones, with a keyboard, and in light and dark themes

## Quick start

You need [Node.js](https://nodejs.org) 22.18 or newer.

```sh
git clone https://github.com/rahulps1000/botdb-viewer.git
cd botdb-viewer
npm ci
npm run dev
```

Open http://localhost:3000 and choose **Try the demo**, or paste an access token. To get one, open [@BotFather](https://t.me/BotFather), choose your bot, then **Serverless**, **CLI Access** and **Access token**.

## Self-hosting

BotDB Viewer needs no database, secret keys or environment variables.

### On Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frahulps1000%2Fbotdb-viewer)

1. Choose the button above and follow the steps. Keep the default settings.
2. Add a rate limit, described next, before you share the address.

#### Add a rate limit

The site has no rate limit of its own. Serverless instances don't share memory, so a counter in the code wouldn't work. Use Vercel Firewall instead. It's available on every plan, and the free Hobby plan includes one rate limit rule per project.

1. Open your project on Vercel, then **Firewall**.
2. Choose **Configure**, then **+ New Rule**, and name it.
3. Under **If**, choose **Request Path**, **Equals** and enter `/api/db`.
4. Under **Then**, choose **Rate Limit** with a **Fixed Window**.
5. Set the time window to 60 seconds and the limit to 60 requests, with **IP** as the key. Raise the limit if people who share a network get blocked.
6. Keep the action **Too Many Requests (429)** and save the rule.
7. Choose **Review Changes**, then **Publish**.

Vercel counts each region separately, and may charge for this on paid plans. Its [rate limiting guide](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) has the current details.

### On your own server

```sh
npm ci
npm run build
npm start
```

This starts the site on port 3000. To make it public, put it behind a reverse proxy that:

- uses HTTPS, because access tokens pass through it
- passes on the original `Host` header, because the site refuses requests that seem to come from another site
- waits at least 30 seconds for an answer
- limits how often one visitor can call `/api/db`
- doesn't log request headers or bodies, because they hold tokens and queries

### Before you share your copy

- Change `REPOSITORY_URL` in [lib/site.ts](lib/site.ts) if you changed the code, so your visitors can find your version.
- Review the [Privacy page](app/privacy/page.tsx) and the table on the [About page](app/about/page.tsx). They name Vercel as the hosting company.

## How it works

```mermaid
flowchart LR
  browser[Your browser] --> server[This site's server] --> telegram[Telegram] --> database[(Your bot's database)]
```

The browser sends each request to one address, `/api/db`. The server checks it, builds a query that can only read, and asks Telegram to run it with a small fixed program. That program is never added to your bot. A server is needed because Telegram doesn't accept these requests directly from a web page.

## Security

**Your access token can also change your bot's code. Treat it like a password, and only use it on a site you trust.**

- The token stays in the page's memory. It's never put in browser storage, cookies, page addresses or logs, and refreshing clears it.
- The token and your data do pass through the site's server on their way to and from Telegram. The server doesn't save or log them.
- The server accepts only `SELECT`, `WITH` and `VALUES` queries, and runs them inside another query so that statements that write can't run.
- The server only ever contacts `cloud.telegram.org`.
- Database values are always shown as plain text, never as HTML.

To report a problem, see [SECURITY.md](SECURITY.md). Never post a token in an issue.

## Limits

- It only reads. You can't add, edit or delete data.
- It uses a part of Telegram that has no public documentation, so it may stop working if Telegram changes it.
- Telegram gets 25 seconds to answer. Searching or sorting a very large table may take longer than that and fail.
- Very long values are shortened to 2,000 characters, and binary data shows only its size.
- Search ignores upper and lower case for the letters A to Z only.

## Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to run the site with a pretend Telegram server, so you don't need a bot.

## License

[MIT](LICENSE)

This is an independent project, not affiliated with or endorsed by Telegram.
