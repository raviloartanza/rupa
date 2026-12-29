// A theme's page in the simulator's Safari, as tests/ios's walks take it: pressed, waited for, and
// gone through by the dock's icons.
import { pause, type safari } from "./simulator.mts";

export type Phone = Awaited<ReturnType<typeof safari>>;
export const FRAME = ".carrier iframe";

/** In a page: presses what the selector names, and says what was in the way of it, if anything.
    By script: safaridriver's own finger, in this simulator, goes down and does not come up, which
    is a long press and no click. */
export const PRESS = `
  const link = document.querySelector(arguments[0]), box = link.getBoundingClientRect();
  const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  const covered = at && link.contains(at) ? "" : "covered by " + (at ? at.tagName + " " + at.getAttribute("class") : "nothing");
  link.click();
  return covered;
`;

export async function until(phone: Phone, what: string, script: string) {
  for (let turn = 0; turn < 120; turn++) {
    if (await phone.run<boolean>(script)) return;
    await pause(500);
  }
  throw new Error(`${what} did not come`);
}

/** Until the theme of the page stands, seen. */
export const up = (phone: Phone) =>
  until(phone, "the theme", `return !!document.querySelector("${FRAME}")?.contentDocument?.documentElement.hasAttribute("data-ready") && !!document.querySelector(".carrier[data-up]") && !document.querySelector(".veil:not([hidden])")`);

/** By the dock's icon to another of the theme's pages, until it stands. Says what was in the way
    of the press, if anything. */
export async function toPage(phone: Phone, slug: string, to: string) {
  // Drawn together, the dock shows the page in view alone: its icon opens it again.
  if (await phone.run<boolean>(`return !!document.querySelector(".dock[data-slim]")`)) {
    await phone.run(PRESS, ".dock .page-icon[aria-current]");
    await pause(1200);
  }
  const address = `/themes/${slug}${to === "landing" ? "" : `/${to}`}`;
  const covered = await phone.run<string>(PRESS, `.dock .page-icon[href="${address}"]`);
  await until(phone, `the ${to} page of ${slug}`, `const inside = document.querySelector("${FRAME}").contentDocument;
    return location.pathname === "${address}" && !inside.querySelector('[data-page="${to}"]').hidden && !inside.documentElement.dataset.moving
      && document.querySelector('.dock .page-icon[aria-current]')?.getAttribute("href") === "${address}"`);
  await pause(1500);
  return covered;
}
