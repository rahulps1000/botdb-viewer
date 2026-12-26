export const TOKEN_PATTERN = /^app\d+:[A-Za-z0-9_-]+$/;

/** Returns what is wrong with a token, or null when its format is valid. Never echoes the token. */
export function tokenProblem(token: string): string | null {
  if (TOKEN_PATTERN.test(token)) return null;
  if (/^\d+:/.test(token)) {
    return "This looks like your bot's normal API token. You need the Serverless access token, which starts with \"app\".";
  }
  return 'This isn\'t a Serverless access token. It should look like "app", then numbers, a colon and a secret.';
}
