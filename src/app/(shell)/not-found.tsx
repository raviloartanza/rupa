// A theme there is not.
import type { Metadata } from "next";
import { NotFoundPage } from "@/shell/not-found/not-found";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <NotFoundPage />;
}
