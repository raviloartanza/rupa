// Runs before a frame's first paint: an address with settings waits for them, and a frame
// shown inside a theme's page lies under its dock.
if (location.search) document.documentElement.dataset.pending = "";
if (window.parent !== window) document.documentElement.dataset.docked = "";
