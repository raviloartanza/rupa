// A change above the window's place (a new typeface) must not move what is read.

/** What stands in the page's own flow and reaches below the window's top edge. */
const inSight = (element: Element) =>
  [...element.children].filter((child) => {
    const box = child.getBoundingClientRect();
    return box.height > 0 && box.bottom > 0 && !/fixed|sticky|absolute/.test(getComputedStyle(child).position);
  });

/** The first thing, in the page's order, that begins within the window: inside what the top edge
    cuts, or after it, where only the end of that is in sight. */
function beginning(element: Element): Element | undefined {
  for (const child of inSight(element)) {
    const { top } = child.getBoundingClientRect();
    if (top >= window.innerHeight) return;
    const found = top >= 0 ? child : beginning(child);
    if (found) return found;
  }
}

/** What is read at the window's top: what begins there, or else what its top edge cuts. Found by
    the boxes, since a press finds nothing while a look is spreading. */
function readAtTop() {
  let element: Element = beginning(document.body) ?? document.body;
  if (element === document.body) for (let cut = inSight(element)[0]; cut; cut = inSight(cut)[0]) element = cut;
  return element;
}

/** Changes what stands above the window's place without moving what is read: not every
    browser holds it by itself, so it is held here alone. */
export function holding(change: () => void) {
  if (window.scrollY <= 0) return change();
  const root = document.documentElement;
  const read = readAtTop();
  const own = root.style.overflowAnchor;
  root.style.overflowAnchor = "none";
  const was = read.getBoundingClientRect().top;
  change();
  // To a place, in one absolute step: a step from here is taken twice by Safari on iOS in a
  // theme's frame (docs/ARCHITECTURE.md, The way to a room).
  window.scrollTo({ top: window.scrollY + read.getBoundingClientRect().top - was, behavior: "instant" });
  root.style.overflowAnchor = own;
}
