// What moves and what answers. mount(root) wires the tabs, the dialog, and the choice in
// the hero at once; start() lets sections rise as they are scrolled into view; seek(seconds) draws
// the page as it is at that moment, for whoever holds the clock. No timers: time is given.

export function mount(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController();
  const signal = listening.signal;
  const rising = [...root.querySelectorAll("[data-rise]")];
  let running = false;

  // A section rises once, when its top is within the lower edge of the window.
  const arrive = () => {
    for (const element of rising) {
      if (calm.matches || element.getBoundingClientRect().top < window.innerHeight * 0.92) element.setAttribute("data-in", "");
    }
  };

  const select = (tab) => {
    for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
      const chosen = other === tab;
      other.setAttribute("aria-selected", String(chosen));
      other.tabIndex = chosen ? 0 : -1;
      const panel = document.getElementById(other.getAttribute("aria-controls"));
      if (panel) panel.hidden = !chosen;
    }
  };

  const choose = (button) => {
    const value = button.dataset.choose;
    for (const other of button.parentElement.children) other.setAttribute("aria-pressed", String(other === button));
    for (const part of root.querySelectorAll("[data-when]")) part.hidden = part.dataset.when !== value;
    const stage = root.querySelector("[data-scene]");
    if (stage) stage.dataset.level = value;
  };

  root.addEventListener(
    "click",
    (event) => {
      const target = event.target.closest("button, [role='tab']");
      if (!target) return;
      if (target.getAttribute("role") === "tab") select(target);
      else if (target.dataset.choose) choose(target);
      else if (target.dataset.open) root.querySelector(`dialog[data-name="${target.dataset.open}"]`)?.showModal();
      else if (target.hasAttribute("data-close")) target.closest("dialog")?.close();
    },
    { signal },
  );
  // Arrow keys move along the tabs.
  root.addEventListener(
    "keydown",
    (event) => {
      const tab = event.target.closest('[role="tab"]');
      const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!tab || !way) return;
      const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
      const next = tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
      select(next);
      next.focus();
    },
    { signal },
  );
  for (const change of ["scroll", "resize"]) window.addEventListener(change, () => running && arrive(), { passive: true, signal });
  arrive();

  return {
    start() {
      running = true;
      arrive();
    },
    stop() {
      running = false;
    },
    seek() {
      running = false;
      arrive();
    },
    dispose() {
      listening.abort();
    },
  };
}
