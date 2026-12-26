# Security

## Report a problem privately

Please don't open a public issue. Use the [private report form](https://github.com/rahulps1000/botdb-viewer/security/advisories/new), which only the maintainers can see.

Include what could go wrong, the steps to repeat it, and the version or commit you used. The test tokens in [CONTRIBUTING.md](CONTRIBUTING.md) let you show most problems without a real bot.

**Never include a real access token or database rows, even in a private report.**

Fixes go into the newest version only.

## What counts

These are especially important:

- A way to change data, or run anything other than a reading query
- A token, query or database row that ends up in a log, address, error message or browser storage
- Database content that runs as code in the browser
- A way to make the server contact anything other than Telegram

## If your token was exposed

An access token can change your bot's code, so act quickly. In @BotFather, open your bot, then **Serverless** and **CLI Access**, and look for a way to replace the token. Telegram's documentation doesn't describe this step. If you can't find it, contact Telegram. Then check that your bot's code hasn't changed.
