// While a view transition runs, the browser finds nothing under a press: it takes the page to
// be a picture. No press waits for a movement (DESIGN.md, Motion), so each is handed to what
// stands where it landed, and the movement goes on. The shell and a frame both use it.

/** As far as a finger may drift and still have pressed. */
const DRIFT = 10;

const holds = (element: Element, x: number, y: number) => {
  const box = element.getBoundingClientRect();
  return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
};

/** What a press does something to, in the shell or in any theme. */
const CONTROLS = "a[href], button, input, textarea, select, label, summary, [role='button'], [role='tab']";

/** The control at a point, read from the boxes: a dialog that shuts the rest out is all there
    is, an open menu lies over the bar, and the bar over the page. */
function controlAt(x: number, y: number) {
  const over =
    document.querySelector("dialog:modal") ??
    [...document.querySelectorAll(":popover-open")].findLast((menu) => holds(menu, x, y)) ??
    // A bar may hang below its own box, as the navbar's sheet does.
    [...document.querySelectorAll("header")].find((bar) => [bar, ...bar.children].some((part) => holds(part, x, y)));
  const controls = [...(over ?? document).querySelectorAll<HTMLElement>(CONTROLS)];
  return controls.findLast(
    (control) => holds(control, x, y) && !control.closest("[inert]") && control.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && getComputedStyle(control).pointerEvents !== "none",
  );
}

/** Menus that the browser has shut for a handed press, to be shown again. */
const shut: HTMLElement[] = [];
const showAgain = () => shut.splice(0).forEach((menu) => menu.isConnected && !menu.matches(":popover-open") && menu.showPopover());

export function pressThrough(transition: ViewTransition) {
  let pressed: { control: HTMLElement; menu: Element | null; x: number; y: number } | undefined;
  const down = (event: PointerEvent) => {
    // Before this press is read: it may come before the frame that would have shown them.
    showAgain();
    // A press that the page does find is left to the page.
    const control = event.target === document.documentElement && !event.button ? controlAt(event.clientX, event.clientY) : undefined;
    pressed = control && { control, menu: control.closest(":popover-open"), x: event.clientX, y: event.clientY };
  };
  const up = (event: PointerEvent) => {
    const press = pressed;
    pressed = undefined;
    if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRIFT) return;
    const before = new Set(document.querySelectorAll(":popover-open"));
    press.control.focus({ preventScroll: true });
    press.control.click();
    // The browser shuts every menu for a press that it found nowhere. The one the press was
    // in, unless what was pressed closed it itself, and one that it opened, stay.
    const inside = press.menu?.matches(":popover-open") ? press.menu : null;
    const kept = [...document.querySelectorAll<HTMLElement>(":popover-open")].filter((menu) => menu === inside || !before.has(menu));
    if (inside instanceof HTMLElement && !kept.includes(inside)) kept.push(inside);
    // In the next frame, since the browser shuts them after this has run.
    shut.push(...kept);
    requestAnimationFrame(showAgain);
  };
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("pointerup", up, true);
  const done = () => {
    window.removeEventListener("pointerdown", down, true);
    window.removeEventListener("pointerup", up, true);
  };
  void transition.finished.then(done, done);
}
