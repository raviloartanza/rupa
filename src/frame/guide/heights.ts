// The true heights of what a page skips while it is out of sight (docs/ARCHITECTURE.md, The way to
// a room): the guide's rooms, and whatever else of a theme is skipped by the same rule. Until one
// is drawn it takes an estimate, and everything after it moves when that turns true. So each is
// drawn once, and its height written as the one it is skipped at: a few at a time while the page
// rests, and what is left then, at a press.

/** How many are learnt at a time, so that learning is never felt. */
export const FEW = 3;
/** How long the page is left alone after it has moved. */
const RESTS = 250;

/** What each height was learnt in. */
const learnt = new WeakMap<HTMLElement, string>();
/** How often typefaces have come in since the page rests. */
let faces = 0;

/** What a height holds for: the window and the type. */
function setting() {
  const style = getComputedStyle(document.documentElement);
  return [innerWidth, innerHeight, faces, style.fontSize, style.getPropertyValue("--font-display"), style.getPropertyValue("--font-body")].join();
}

let skipped: HTMLElement[] | undefined;
function find(under: Element, into: HTMLElement[] = []) {
  for (const one of under.children as HTMLCollectionOf<HTMLElement>) {
    if (getComputedStyle(one).contentVisibility === "auto") into.push(one);
    else find(one, into);
  }
  return into;
}
/** All that the page skips while out of sight. Looked for once, before any of it is drawn here. */
const all = () => (skipped && skipped[0]?.isConnected !== false ? skipped : (skipped = find(document.body)));

/** Draws these, wherever they stand, and writes their true heights. Returns what lets them be
    skipped again: to be called two frames on or later, when a browser has kept what it drew. */
function draw(these: HTMLElement[]) {
  const at = setting();
  // Contained as it is while skipped, so that drawing it changes no other measure.
  for (const one of these) Object.assign(one.style, { contentVisibility: "visible", contain: "content" });
  for (const one of these) {
    const style = getComputedStyle(one);
    const edges = [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth].reduce((sum, edge) => sum + parseFloat(edge), 0);
    one.style.setProperty("contain-intrinsic-block-size", `auto ${one.getBoundingClientRect().height - edges}px`);
    learnt.set(one, at);
  }
  return () => {
    for (const one of these) Object.assign(one.style, { contentVisibility: "", contain: "" });
  };
}

/** Learns now what is not known of all that stands before the target, which decides where it is,
    and of a window's worth from there on, without which the page may end too soon. The rest is
    learnt while the page rests; no more than `most` of them in one go. Heights change by it.
    Returns what `draw` does, or nothing where all of that was known. */
export function learn(target: Element, most = Infinity) {
  const at = setting();
  let room = innerHeight;
  const unknown = all().filter((one) => {
    // What is in a page out of view has no height to be learnt.
    if (!one.getClientRects().length) return false;
    if (!(one.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      if (room <= 0) return false;
      room -= one.offsetHeight;
    }
    return learnt.get(one) !== at;
  }).slice(0, most);
  return unknown.length ? draw(unknown) : undefined;
}

/** Learns while the page rests, from now until the signal, and anew when the window or the type
    changes. Nothing while the visitor scrolls, and nothing that stands above the window: where a
    browser does not hold the place, a true height there would move what is read. Returns what
    asks for another round, for when something new has come into the page. */
export function keepLearnt(signal: AbortSignal) {
  let timer = 0, moved = -RESTS;
  const later = (wait: number) => void (timer ||= window.setTimeout(some, wait));
  async function some() {
    timer = 0;
    if (performance.now() - moved < RESTS || "going" in document.documentElement.dataset) return later(RESTS);
    const at = setting();
    const few = all().filter((one) => learnt.get(one) !== at && one.getBoundingClientRect().bottom > 0).slice(0, FEW);
    if (!few.length) return;
    const drawn = draw(few);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    drawn();
    if (!signal.aborted) later(0);
  }
  addEventListener("scroll", () => void (moved = performance.now()), { passive: true, signal });
  addEventListener("resize", () => later(RESTS), { signal });
  document.fonts.addEventListener("loadingdone", () => void (faces++, later(RESTS)), { signal });
  // A look is written to the root's style.
  const looks = new MutationObserver(() => later(RESTS));
  looks.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
  signal.addEventListener("abort", () => {
    looks.disconnect();
    clearTimeout(timer);
  });
  later(RESTS);
  return () => later(RESTS);
}
