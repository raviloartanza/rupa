import { Brand } from "@/shell/brand";
import { ModeSwitch } from "@/shell/mode-switch";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-6 py-5">
        <Brand />
        <ModeSwitch />
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-28">
        <h1 className="type-display max-w-[clamp(20rem,54vw,50rem)] text-center text-balance">Pick a look. Your agent builds it.</h1>
      </main>
    </div>
  );
}
