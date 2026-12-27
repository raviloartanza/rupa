// A change above the window's place (a new typeface) must not move what is read.

/** The first thing that begins within the window, or else what its top edge cuts: found by
    the boxes, since a press finds nothing while a look is spreading. */
function readAtTop() {
  let element: Element = document.body;
  for (;;) {
    const next = [...element.children].find((child) => {
      const box = child.getBoundingClientRect();
      return box.height > 0 && box.bottom > 0 && !/fixed|sticky|absolute/.test(getComputedStyle(child).position);
    });
    if (!next) return element;
    if (next.getBoundingClientRect().top >= 0) return next;
    element = next;
  }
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
