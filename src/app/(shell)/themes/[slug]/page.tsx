// A first page for each theme, so that a panel leads somewhere: who it is and its
// frame. The fitting room takes this address later.
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/shell/footer";
import { Stitch } from "@/shell/stitch";
import { ThemeFrame } from "@/shell/theme-frame";
import { TopBar } from "@/shell/top-bar";
import { themeBySlug, themes } from "@/themes";

export const dynamicParams = false;

export function generateStaticParams() {
  return themes.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/themes/[slug]">): Promise<Metadata> {
  const theme = themeBySlug((await params).slug);
  return theme ? { title: `${theme.name} · Rupa`, description: theme.summary } : {};
}

export default async function ThemePage({ params }: PageProps<"/themes/[slug]">) {
  const theme = themeBySlug((await params).slug);
  if (!theme) notFound();
  return (
    <>
      <div className="theme-page">
        <TopBar />
        <main>
          <Link href="/" className="button button-quiet theme-back">
            <ArrowLeft size={18} aria-hidden="true" />
            Back to the rail
            <Stitch />
          </Link>
          <div className="theme-head">
            <h1 className="type-title">{theme.name}</h1>
            <p className="type-interface text-ink-soft">{theme.mood[0].toUpperCase() + theme.mood.slice(1)}</p>
            <p>{theme.summary}</p>
          </div>
          <ThemeFrame slug={theme.slug} name={theme.name} />
        </main>
      </div>
      <Footer />
    </>
  );
}
