import type { Metadata } from "next";
import { Viewer } from "@/components/viewer/viewer";

export const metadata: Metadata = {
  title: "Viewer",
  description: "Browse your Telegram Serverless bot's tables and rows.",
};

export default function ViewerPage() {
  return <Viewer />;
}
