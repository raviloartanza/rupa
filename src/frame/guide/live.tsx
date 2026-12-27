"use client";

// What makes a guide live, whatever its theme: the figures follow the tokens in force, the
// contents mark the place, a press in them takes the page there, and "Play again" plays a
// motion on the large example.
import { useEffect } from "react";
import { curve } from "./curve";
import { LENGTH, shown } from "./figures";
import type { Act } from "./types";
import { go } from "./way";

function live(guide: HTMLElement) {
  const gone = new AbortController(), { signal } = gone;
  const root = document.documentElement;

  // --- Figures. A look is written to the root's style, and so is the light's level: only what
  // changed is written again. A fluid length is read as it comes to in this window.
  const figures = [...guide.querySelectorAll<HTMLElement>("[data-token]")];
  const curves = [...guide.querySelectorAll<SVGPathElement>("[data-curve]")];
  const ruler = guide.appendChild(document.createElement("i"));
  ruler.hidden = true;
  const pixels = (length: string) => {
    ruler.style.fontSize = length;
    return `${Math.round(parseFloat(getComputedStyle(ruler).fontSize))}px`;
  };
  let asked = 0;
  const read = () => {
    asked = 0;
    const style = getComputedStyle(root);
    const values = new Map<string, string>();
    const of = (name: string) => values.get(name) ?? (values.set(name, style.getPropertyValue(`--${name}`)), values.get(name)!);
    for (const figure of figures) {
      const token = figure.dataset.token!, raw = of(token);
      const value = raw && LENGTH.test(token) ? pixels(raw) : shown(token, raw);
      if (value && figure.textContent !== value) figure.textContent = value;
    }
    for (const path of curves) path.setAttribute("d", curve(of(path.dataset.curve!)));
  };
  const ask = () => void (asked ||= requestAnimationFrame(read));
  const looks = new MutationObserver(ask);
  looks.observe(root, { attributes: true, attributeFilter: ["style"] });
  addEventListener("resize", ask, { signal });
  read();

  // --- The thin divider between one row of the colours' groups and the next: only the window
  // knows which group begins a row, and it lays the line (guide.css).
  const colours = guide.querySelector<HTMLElement>(".colour-groups")!;
  const rows = new ResizeObserver(() => {
    const groups = [...colours.children] as HTMLElement[];
    const tops = groups.map((group) => group.offsetTop);
    groups.forEach((group, at) => group.toggleAttribute("data-parted", at > 0 && tops[at] > tops[at - 1]));
  });
  rows.observe(colours);

  // --- The place: the first room or foundation in a band across the window, a fifth of the way
  // down. The contents mark it, and the mark travels there. On a narrow screen the contents are
  // two rows, and the lower one holds the entries of the group in force; the band lies no higher
  // than below them, where the end of the entry before a place that was gone to is hidden.
  const nav = guide.querySelector<HTMLElement>(".guide-contents")!;
  const groups = [...nav.querySelectorAll<HTMLElement>(".guide-contents-group")];
  const names = [...nav.querySelectorAll<HTMLAnchorElement>(".guide-names a")];
  const links = new Map([...nav.querySelectorAll<HTMLAnchorElement>(".guide-lists a")].map((link) => [link.hash.slice(1), link]));
  const places = [...guide.querySelectorAll<HTMLElement>(".found, .room")];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // --- The end. What a theme has under its guide would push the contents up at a laptop's side.
  // They are cut from below as it comes instead (guide.css), and the entry in force is kept
  // high enough to stay above the cut, so that nothing in them moves. A tablet's and a phone's
  // bar is short and nothing pushes it, so nothing is measured for it: their rooms change the
  // page's height all the way down a long scroll.
  const wide = window.matchMedia("(min-width: 1024px)");
  let top = 0, under = 0;
  const cut = () => {
    if (wide.matches) nav.style.setProperty("--guide-left", `${Math.floor(Math.min(innerHeight, guide.getBoundingClientRect().bottom - top))}px`);
  };
  const measure = () => {
    if (!wide.matches) return;
    top = parseFloat(getComputedStyle(nav).top) || 0;
    under = Math.max(0, root.scrollHeight - (guide.getBoundingClientRect().bottom + scrollY));
    // Room past the last entry, so that it can stand above the cut.
    nav.style.setProperty("--guide-past", `${Math.round(Math.max(0, under - 80))}px`);
    cut();
  };
  const stands = new ResizeObserver(measure);
  stands.observe(document.body);
  addEventListener("scroll", cut, { passive: true, signal });
  addEventListener("resize", measure, { signal });
  measure();

  /** Lays its row's mark behind a link; from where it stands, by the mark's own transition. */
  const lay = (link: HTMLAnchorElement, travel: boolean) => {
    // Each row's mark is a child of what the link is placed by, which is where the plan says.
    const mark = link.offsetParent?.querySelector<HTMLElement>(":scope > .guide-mark");
    if (!mark) return;
    // One that stood nowhere yet has nowhere to travel from.
    if (!travel || mark.hidden) mark.style.transition = "none";
    mark.hidden = false;
    Object.assign(mark.style, { translate: `${link.offsetLeft}px ${link.offsetTop}px`, width: `${link.offsetWidth}px`, height: `${link.offsetHeight}px` });
    void mark.offsetWidth; // it stands before the way is set again
    mark.style.transition = "";
  };
  /** The row moves itself, and only itself, only as far as it takes to bring the marked link
      back into sight: a link that is in sight stays where it stands. */
  const sight = (link: HTMLAnchorElement, behavior: ScrollBehavior) => {
    let box: HTMLElement = link.parentElement!;
    while (box !== nav && box.scrollWidth <= box.clientWidth && box.scrollHeight <= box.clientHeight) box = box.parentElement!;
    const frame = box.getBoundingClientRect(), at = link.getBoundingClientRect();
    /** How far off the link stands on one side or the other, with a little room to spare. */
    const off = (from: number, to: number, low: number, high: number) => (from < low ? from - low - 16 : to > high ? to - high + 16 : 0);
    // In sight, at a laptop's side, is what stays so to the page's end. Counted from the list's
    // own head, as it stands once it holds: before the guide is reached it is far down the window.
    const low = wide.matches ? Math.min(frame.height, innerHeight - under - top) : frame.height;
    const left = off(at.left, at.right, frame.left, frame.right), down = off(at.top - frame.top, at.bottom - frame.top, 0, low);
    // To a place and not by a distance, which Safari on iOS may take twice (way.ts).
    if (left || down) box.scrollTo({ left: box.scrollLeft + left, top: box.scrollTop + down, behavior });
  };

  let current: HTMLAnchorElement | undefined, name: HTMLAnchorElement | undefined;
  /** Puts the rows where their marked links are: `travel` for a change the visitor watches.
      `pressed` for one made by a press in the contents, which moves no row. */
  const arrange = (travel: boolean, brought = false, pressed = false) => {
    if (!current || !name) return;
    const glide = travel && !calm.matches ? "smooth" : "instant";
    const rows = name.offsetParent !== null;
    // A list just brought into the lower row arrives with its mark already in place.
    const arrives = rows && brought;
    if (arrives) sight(current, "instant");
    else if (!pressed) sight(current, glide);
    lay(current, travel && !arrives);
    if (rows) {
      if (!pressed) sight(name, glide);
      lay(name, travel);
    }
  };
  const place = (id: string, travel = true, pressed = false) => {
    const link = links.get(id);
    if (!link || link === current) return;
    const group = link.closest<HTMLElement>(".guide-contents-group")!;
    const brought = current?.closest(".guide-contents-group") !== group;
    current?.removeAttribute("aria-current");
    (current = link).setAttribute("aria-current", "location");
    for (const other of groups) other.toggleAttribute("data-current", other === group);
    name?.removeAttribute("aria-current");
    (name = names[groups.indexOf(group)]).setAttribute("aria-current", "true");
    arrange(travel, brought, pressed);
  };
  place(places[0].id, false);

  // While the page is on its own way, the mark waits at where it is going.
  let held = false;
  const seen = new Set<Element>();
  let watch: IntersectionObserver | undefined;
  /** Lays the band where this window has it. */
  const across = () => {
    watch?.disconnect();
    seen.clear();
    const from = Math.round(Math.max(innerHeight * 0.2, wide.matches ? 0 : 96));
    watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) seen.add(target);
        else seen.delete(target);
        if (!held) place(places.find((one) => seen.has(one))?.id ?? "");
      },
      { rootMargin: `-${from}px 0px -${Math.round(innerHeight * 0.95) - from}px 0px` },
    );
    for (const one of places) watch.observe(one);
  };
  across();
  addEventListener("resize", across, { signal });
  const sized = new ResizeObserver(() => arrange(false));
  sized.observe(nav);
  // The contents are shown where they stay: with the guide at the top of the window, or above it.
  // Seen as the guide crosses a band a few pixels deep there. What it finds as the page opens is
  // there at once: a fade from shown would be seen, faint, over a theme still at its top.
  let told = false;
  const reached = new IntersectionObserver(
    (entries) => {
      // The last of them is how things stand: a jump can tell of the guide twice at once, gone and
      // there. A window of no height, as one is while a melt is made ready, tells nothing.
      const last = entries.at(-1)!;
      if (last.rootBounds?.height === 0) return;
      nav.style.transition = told ? "" : "none";
      told = true;
      nav.toggleAttribute("data-away", !last.isIntersecting);
    },
    { rootMargin: "0px 0px -99.5% 0px" },
  );
  reached.observe(guide);

  // --- The way there. A press on a link into the guide moves the page by the frame's own hand;
  // the address and the keyboard go with it, as they do with any link within a page. The history
  // does not: a frame shares it with the page that holds it, whose way back must find its own
  // entry on top (frame.tsx).
  let stop: (() => void) | undefined, journeys = 0;
  const travel = (target: HTMLElement, pressed = false) => {
    // A way under way is taken over by the new one, which goes on from where it was seen (way.ts).
    const mine = ++journeys;
    held = true;
    place(target.id, true, pressed);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    stop = go(target, () => {
      // The way's own last step is told a frame later; a scroll after that is the visitor's.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => addEventListener("scroll", () => void (mine === journeys && (held = false)), { once: true, signal })),
      );
    });
  };
  document.addEventListener(
    "click",
    (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#guide"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!link || !target) return;
      event.preventDefault();
      // An example's link to its own room is there to be seen, not to go anywhere.
      if (target.contains(link)) return;
      if (location.hash !== link.hash) history.replaceState(null, "", link.hash);
      travel(target, nav.contains(link));
    },
    { signal },
  );

  // An address that names a room: the browser set off for it by the estimated heights. Once
  // the type is in, the page goes there at once.
  const named = location.hash.startsWith("#guide") && document.getElementById(location.hash.slice(1));
  if (named) void document.fonts.ready.then(() => signal.aborted || (stop = go(named, undefined, true)));

  // --- "Play again": the acts of one button, on its own stage; a second press starts over.
  const playing = new Map<Element, number[]>();
  const act = (stage: Element, what: Act) => {
    for (const element of what.on ? stage.querySelectorAll<HTMLElement>(what.on) : [stage as HTMLElement]) {
      if ("state" in what) {
        if (what.state) element.setAttribute("data-state", what.state);
        else element.removeAttribute("data-state");
      } else if ("press" in what) element.click();
      else if ("attr" in what) {
        const [name, value] = what.attr;
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      } else if (element instanceof HTMLInputElement) {
        element.value = what.value;
        element.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  };
  guide.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-replay]");
      if (!button) return;
      const room = button.closest(".room, .found")!;
      const stage = room.querySelector("[data-stage]")!;
      playing.get(stage)?.forEach(clearTimeout);
      playing.set(
        stage,
        (JSON.parse(button.dataset.replay!) as Act[]).map((what) => window.setTimeout(() => act(stage, what), what.at)),
      );
    },
    { signal },
  );

  return () => {
    gone.abort();
    stop?.();
    looks.disconnect();
    rows.disconnect();
    watch?.disconnect();
    reached.disconnect();
    sized.disconnect();
    stands.disconnect();
    ruler.remove();
    cancelAnimationFrame(asked);
    for (const timers of playing.values()) timers.forEach(clearTimeout);
  };
}

export function Live() {
  useEffect(() => live(document.getElementById("guide")!), []);
  return null;
}
