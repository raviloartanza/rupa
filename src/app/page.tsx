import { Brand } from "@/shell/brand";

// A placeholder until the gallery takes this address.
export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col px-4 md:px-8 lg:px-12">
      <header className="flex h-16 items-center">
        <Brand />
      </header>
      <main className="flex flex-1 flex-col justify-center gap-8 py-12">
        {/* Two lines on the laptop, one a phrase on the tablet, four on the phone. From the
            tablet up the letters are taken in a little, so a line fits its width. The gap between
            the phrases keeps the descender of "Try" clear of the line under it, and the negative
            margin lines the letters up with the logo and the body text. */}
        <h1 className="type-display -ml-[0.03em] md:[font-stretch:93%]">
          <span className="block lg:inline">Try it on.</span> <span className="mt-[0.06em] block lg:inline">Alter it.</span>{" "}
          <span className="mt-[0.06em] block">
            <span className="block md:inline">Take the</span> <span className="block md:inline">pattern.</span>
          </span>
        </h1>
        <p className="max-w-md text-pretty text-ink-soft">
          A free gallery of complete app themes: alter one to fit, then give your coding agent the prompt that builds
          it.
        </p>
      </main>
    </div>
  );
}
