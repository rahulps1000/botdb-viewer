"use client";

import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useContext,
  useState,
} from "react";
import type { TablesResult } from "./api";
import { DEMO_TABLES } from "./demo-data";

/** Demo mode has no token, so it can't make a request. */
export type Session = { token: string | null; database: TablesResult };

export const DEMO_SESSION: Session = {
  token: null,
  database: { tables: DEMO_TABLES, source: "database" },
};

type SessionContext = {
  session?: Session;
  setSession: Dispatch<SetStateAction<Session | undefined>>;
};
const Context = createContext<SessionContext | null>(null);

/** The token lives only in this React state, so refreshing or closing the page clears it. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>();
  return <Context value={{ session, setSession }}>{children}</Context>;
}

export function useSession(): SessionContext {
  const context = useContext(Context);
  if (!context) throw new Error("useSession needs SessionProvider above it.");
  return context;
}
