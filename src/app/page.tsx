import { Brand } from "@/shell/brand";

// A placeholder until the gallery takes this address.
export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col px-4 md:px-8 lg:px-12">
      <header className="flex h-16 items-center">
        <Brand />
      </header>
      <main className="flex flex-1 flex-col justify-center gap-8 py-12">
        {/* Each line is a block, so the breaks hold at every width. The space between the
            phrases keeps the descender of "Try" clear of the line under it, and the negative
            margin lines the letters up with the logo and the body text. */}
        <h1 className="type-display -ml-[0.03em]">
          <span className="block">Try it on.</span> <span className="mt-2 block lg:mt-4">Alter it.</span>{" "}
          <span className="mt-2 block lg:mt-4">Take the</span> <span className="block">pattern.</span>
        </h1>
        <p className="max-w-md text-pretty text-ink-soft">
          A free gallery of complete app themes: alter one to fit, then give your coding agent the prompt that builds
          it.
        </p>
      </main>
    </div>
  );
}
