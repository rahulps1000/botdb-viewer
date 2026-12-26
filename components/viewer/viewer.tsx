"use client";

import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMediaQuery } from "@/hooks/use-mobile";
import { callDb } from "@/lib/db-client";
import { type Session, useSession } from "@/lib/session";
import { RowsPanel } from "./rows-panel";
import { SqlPanel } from "./sql-panel";
import { EmptyState } from "./states";
import { TableList } from "./table-list";

/** Sends the user to Connect when there is no session, for example after a refresh. */
export function Viewer() {
  const router = useRouter();
  const { session, setSession } = useSession();
  useEffect(() => {
    if (!session) router.replace("/");
  }, [session, router]);

  if (!session) return <main id="content" className="flex-1" />;
  return <ConnectedViewer session={session} setSession={setSession} />;
}

type Props = { session: Session; setSession: ReturnType<typeof useSession>["setSession"] };

const PANEL = {
  // Hidden tabs stay mounted, so switching back keeps the page, search and query.
  forceMount: true,
  // The panels start with a field or button, so they don't need to be a keyboard stop themselves.
  tabIndex: -1,
  className: "flex min-h-0 flex-col data-[state=inactive]:hidden",
} as const;

function ConnectedViewer({ session, setSession }: Props) {
  const { token, database } = session;
  const isWide = useMediaQuery("(min-width: 1024px)");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selected, setSelected] = useState<string>();
  const [tab, setTab] = useState("rows");

  const table = selected ?? database.tables[0];
  const title = tab === "sql" ? "SQL query" : (table ?? "No tables");
  const disconnect = () => setSession(undefined);

  function refreshTables() {
    if (token === null) return;
    callDb(token, { op: "tables" }).then(
      // Skipped if the user disconnected meanwhile, so the token can't come back.
      (next) => setSession((current) => current && { token, database: next }),
      (error: Error) => toast.error("Couldn't refresh the table list", { description: error.message }),
    );
  }

  return (
    <SidebarProvider
      // On wide screens the table list is always shown.
      open={isWide || sidebarOpen}
      onOpenChange={setSidebarOpen}
      // Phones give the viewer the full screen and leave the footer below it.
      className="relative h-[calc(100svh-3.5rem)] min-h-0 overflow-hidden md:h-auto md:flex-1 md:basis-0"
    >
      <TableList
        database={database}
        selected={tab === "rows" ? table : undefined}
        onSelect={(next) => {
          setSelected(next);
          setTab("rows");
        }}
      />
      <SidebarInset id="content" className="min-h-0 min-w-0">
        <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1 gap-0">
          <div className="flex min-h-14 flex-wrap items-center gap-x-1 border-b px-4 py-1.5">
            <SidebarTrigger className="-ml-2 lg:hidden" />
            <h1 className="min-w-0 flex-1 truncate pl-1 font-semibold lg:pl-0" title={title}>
              {title}
            </h1>
            {token === null && <Badge variant="outline">Demo data</Badge>}
            <TabsList className="max-md:order-last max-md:w-full md:mx-2">
              <TabsTrigger value="rows" className="px-3">
                Rows
              </TabsTrigger>
              <TabsTrigger value="sql" className="px-3">
                SQL
              </TabsTrigger>
            </TabsList>
            <Button variant="ghost" aria-label="Disconnect" className="max-md:w-11" onClick={disconnect}>
              <LogOutIcon /> <span className="max-md:hidden">Disconnect</span>
            </Button>
          </div>

          <TabsContent value="rows" {...PANEL}>
            {table === undefined ? (
              <EmptyState
                title="This database has no tables"
                action={
                  <Button variant="outline" onClick={refreshTables}>
                    Refresh
                  </Button>
                }
              >
                Add a table to your bot&apos;s schema, deploy it and apply the migration. Then choose Refresh.
              </EmptyState>
            ) : (
              <RowsPanel
                key={table}
                token={token}
                table={table}
                onRefreshTables={refreshTables}
                onDisconnect={disconnect}
              />
            )}
          </TabsContent>
          <TabsContent value="sql" {...PANEL}>
            <SqlPanel token={token} onDisconnect={disconnect} />
          </TabsContent>
        </Tabs>
      </SidebarInset>
    </SidebarProvider>
  );
}
