# Contributing

Thank you for helping. For anything bigger than a small fix, please open an issue first so we can agree on it before you spend time.

**Never put an access token in an issue, pull request, commit, test or screenshot.** It can change a bot's code. Remove personal details from any database rows you share, too.

## Run it without a bot

You need Node.js 22.18 or newer.

```sh
npm ci
npm run dev:mock
```

This starts the site at http://localhost:3000 with a pretend Telegram server that uses a real SQLite database. Connect with one of these test tokens:

| Token | What it shows |
| --- | --- |
| `app1:mock` | A bot with several tables |
| `app2:empty` | A bot with no tables |
| `app3:blocked` | A database that won't list its tables, so the site reads the bot's schema instead |
| `app4:slow` | A bot that never answers, so the request times out |

The pretend server works only in development. A production build always contacts Telegram.

## Check your change

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

You only need the `playwright install` line once. GitHub runs the same checks on every pull request.

## Where things are

| Folder | What's in it |
| --- | --- |
| `app` | Pages, and the one server address, `/api/db` |
| `components` | The interface. `components/ui` comes from shadcn/ui |
| `lib/telegram` | Everything that talks to Telegram |
| `mock` | The pretend Telegram server |
| `tests`, `e2e` | Unit tests and browser tests |

## Rules that keep it safe

- The site only reads. Changes that let it write won't be accepted.
- Never log request headers, request bodies or database rows.
- Never store the token, or put it in an address or an error message.
- Only the server may contact Telegram, and only at its fixed address.
- Show database values as plain text.

Add a test when you change how queries are built or checked.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), such as `fix: keep the search after a refresh`.
