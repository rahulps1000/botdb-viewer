import { CircleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RequestError } from "@/lib/db-client";

export function LoadingRows() {
  return (
    <div aria-hidden className="min-h-0 flex-1 space-y-4 overflow-hidden p-4">
      {Array.from({ length: 12 }, (_, index) => (
        <Skeleton key={index} className="h-5" />
      ))}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-1 p-6 text-center">
      <h2 className="font-medium">{title}</h2>
      <p className="max-w-prose text-muted-foreground">{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

const TITLES: Partial<Record<RequestError["code"], string>> = {
  invalid_token: "Your token no longer works",
  offline: "No connection",
  timeout: "Telegram took too long",
  unavailable: "Telegram isn't answering",
};

type ErrorProps = {
  error: RequestError;
  /** Used when the error has no title of its own. */
  title: string;
  onRetry: () => void;
  onDisconnect: () => void;
};

export function ErrorState({ error, title, onRetry, onDisconnect }: ErrorProps) {
  return (
    <div className="flex-1 overflow-auto p-4">
      <Alert variant="destructive" className="max-w-xl">
        <CircleAlertIcon />
        <AlertTitle>{TITLES[error.code] ?? title}</AlertTitle>
        <AlertDescription className="wrap-anywhere">{error.message}</AlertDescription>
        <div className="col-start-2 mt-3">
          {error.code === "invalid_token" ? (
            <Button onClick={onDisconnect}>Connect again</Button>
          ) : (
            <Button onClick={onRetry}>Try again</Button>
          )}
        </div>
      </Alert>
    </div>
  );
}
