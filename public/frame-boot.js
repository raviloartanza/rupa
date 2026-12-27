// Runs before a frame's first paint: an address with settings waits for them, and a frame
// shown inside a theme's page lies under its dock.
if (location.search) document.documentElement.dataset.pending = "";
if (window.parent !== window) document.documentElement.dataset.docked = "";
// The first press, wheel, touch, or key is told at once, before the theme's script has run: a
// picture that still covers the page gives way to it then (docs/ARCHITECTURE.md, Flight).
if (window.parent !== window) {
  const events = ["pointerdown", "wheel", "touchstart", "keydown"];
  const tell = () => {
    for (const name of events) removeEventListener(name, tell, true);
    window.parent.postMessage({ type: "rupa:touched" }, window.location.origin);
  };
  for (const name of events) addEventListener(name, tell, { capture: true, passive: true });
}
