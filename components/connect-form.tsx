"use client";

import { CircleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callDb } from "@/lib/db-client";
import { DEMO_SESSION, type Session, useSession } from "@/lib/session";
import { tokenProblem } from "@/lib/token";

export function ConnectForm() {
  const router = useRouter();
  const { setSession } = useSession();
  const [token, setToken] = useState("");
  const [error, setError] = useState<string>();
  const [connecting, setConnecting] = useState(false);

  function open(session: Session) {
    setSession(session);
    router.push("/viewer");
  }

  async function connect(event: FormEvent) {
    event.preventDefault();
    const problem = tokenProblem(token);
    setError(problem ?? undefined);
    if (problem) return;

    setConnecting(true);
    try {
      open({ token, database: await callDb(token, { op: "tables" }) });
    } catch (cause) {
      setError((cause as Error).message);
      setConnecting(false);
    }
  }

  return (
    <form onSubmit={connect} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="token">Serverless access token</Label>
        {/* It has no name, so the browser can't put the token in a URL if the form is sent without JavaScript. */}
        <Input
          id="token"
          type="password"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder="app123456:…"
          value={token}
          onChange={(event) => setToken(event.target.value.trim())}
          aria-invalid={error !== undefined}
          aria-describedby="token-help"
        />
        <p id="token-help" className="text-muted-foreground">
          It starts with “app”. This is not your bot&apos;s normal API token.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>Couldn&apos;t connect</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button type="submit" disabled={connecting}>
          {connecting ? "Connecting…" : "Connect"}
        </Button>
        <Button type="button" variant="outline" disabled={connecting} onClick={() => open(DEMO_SESSION)}>
          Try the demo
        </Button>
      </div>
    </form>
  );
}
