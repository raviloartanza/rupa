// Whether the last thing the visitor did was to press a key. Focus that the gallery moves by
// itself is ringed only then. A browser rings it after its own way back as well, where
// nothing was pressed on the page. Kept for as long as the page, past the gallery itself.
let keys = false;

if (typeof window !== "undefined") {
  window.addEventListener("keydown", () => (keys = true), true);
  window.addEventListener("pointerdown", () => (keys = false), true);
}

export const byKeys = () => keys;

/** A key pressed inside a theme's frame, which this window hears of only by message. */
export const pressedKey = () => void (keys = true);
