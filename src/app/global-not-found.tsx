// An address that matches no route. Next.js renders it as it is, so it brings its own
// document and styles.
import type { Metadata } from "next";
import { ShellDocument } from "@/shell/document";
import { NotFoundPage } from "@/shell/not-found/not-found";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found | Rupa" };

export default function GlobalNotFound() {
  return (
    <ShellDocument>
      <NotFoundPage />
    </ShellDocument>
  );
}
