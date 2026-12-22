// The page takes typed commands, prints what it shows a line at a time, and draws a list
// again when it changes. A screen that a command reaches carries data-command, its id, and
// data-about, its line under "help". Call start(document.body) once the page is drawn; it
// returns stop().

// What prints: a list marked for it, the figures, the chart's columns, a table's rows, and
// the fields of a dialog.
const PRINTS = "[data-print], .figures, .chart-groups, tbody, .dialog-form";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener) => target?.addEventListener(type, listener, { signal: stop.signal });
  // A time token in milliseconds: a build tool may write 300ms as .3s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };

  // --- Printing. Each line waits its turn; the stylesheet does the rest.
  const print = (list) => {
    [...list.children].forEach((child, at) => child.style.setProperty("--line", at));
    list.dataset.printed = "";
  };
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        print(target);
      }
    },
    { threshold: 0.05 },
  );
  // Sorted, searched, or narrowed, a list is drawn again from its first line.
  const redrawn = new MutationObserver((changes) => {
    for (const list of new Set(changes.map((change) => change.target))) {
      delete list.dataset.printed;
      void list.offsetWidth; // so the lines start over
      print(list);
    }
  });
  if (!calm.matches) {
    for (const list of root.querySelectorAll(PRINTS)) {
      seen.observe(list);
      if (list.matches("tbody, [data-print]")) redrawn.observe(list, { childList: true });
    }
    for (const typed of root.querySelectorAll("[data-type]")) {
      typed.style.setProperty("--chars", typed.textContent.length + 2); // with its "$ "
      seen.observe(typed);
    }
  }

  // --- The command line.
  const form = root.querySelector("[data-shell]");
  const line = root.querySelector("[data-shell-input]");
  const out = root.querySelector("[data-shell-out]");
  const panes = () => [...root.querySelectorAll("[data-command]")];
  const commands = () => ["help", "keys", "clear", ...panes().map((pane) => pane.dataset.command)];
  const history = [];
  let [at, typing, keys] = [0, 0, true];

  // What is typed goes back to the page as text, never as markup.
  const say = (...lines) => out?.replaceChildren(...lines.map((text) => Object.assign(document.createElement("p"), { textContent: text })));

  function run(typed) {
    const name = typed.trim().toLowerCase().split(/\s+/)[0];
    if (!name || name === "clear") return say();
    // A shortcut of one printing character has to be one the reader can turn off.
    if (name === "keys") return say(`keys: the / and : shortcuts are ${(keys = !keys) ? "on" : "off"}`);
    if (name === "help") {
      return say("help      this list", "keys      turn the / shortcut off or on", "clear     empty this output", ...panes().map((pane) => `${pane.dataset.command.padEnd(10)}${pane.dataset.about}`));
    }
    const pane = panes().find((one) => one.dataset.command === name);
    if (!pane) return say(`${name.slice(0, 40)}: command not found. Type help.`);
    pane.scrollIntoView(); // at once, as a terminal draws a screen
    say(`${name}: ${pane.dataset.about}`);
  }

  // A pressed window or command word is typed into the line, a character at a time, then run.
  function typeAndRun(name, then) {
    clearInterval(typing);
    const finish = () => {
      line.value = "";
      run(name);
      then?.();
    };
    const each = ms("--terminal-char");
    if (calm.matches || !each) return finish();
    let count = 0;
    typing = setInterval(() => {
      line.value = name.slice(0, ++count);
      if (count < name.length) return;
      clearInterval(typing);
      typing = setTimeout(finish, ms("--duration-quick"));
    }, each);
  }

  on(root, "click", (event) => {
    const link = event.target.closest('a[href^="#"], [data-run]');
    if (!link || !line) return;
    const name = link.dataset.run ?? link.getAttribute("href").slice(1);
    const pane = panes().find((one) => one.dataset.command === name);
    if (!pane && name !== "help") return;
    event.preventDefault();
    // A keyboard moves on with the screen; a pointer stays where it is.
    typeAndRun(name, pane && !event.detail ? () => { pane.tabIndex = -1; pane.focus({ preventScroll: true }); } : undefined);
  });

  on(form, "submit", (event) => {
    event.preventDefault();
    const typed = line.value;
    if (typed.trim()) history.push(typed);
    at = history.length;
    line.value = "";
    run(typed);
  });

  on(line, "keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      at = Math.max(0, Math.min(history.length, at + (event.key === "ArrowUp" ? -1 : 1)));
      line.value = history[at] ?? "";
    }
    // Tab completes a half-typed command; on an empty or finished line it moves on.
    if (event.key === "Tab" && !event.shiftKey && line.value) {
      const fits = commands().filter((name) => name.startsWith(line.value.toLowerCase()));
      if (fits.length === 1 && fits[0] !== line.value) {
        event.preventDefault();
        line.value = fits[0];
      }
    }
    if (event.key === "Escape") {
      line.value = "";
      say();
    }
  });

  // A press anywhere else clears the output away, so a finger never has to type "clear".
  on(root, "pointerdown", (event) => {
    if (form && !form.contains(event.target)) say();
  });

  // "/" or ":" reaches the line from anywhere but another field.
  on(window, "keydown", (event) => {
    if (!line || !keys || (event.key !== "/" && event.key !== ":") || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select")) return;
    event.preventDefault();
    line.focus();
  });

  // --- The status line marks the window that fills the middle of the screen.
  const current = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        for (const link of root.querySelectorAll("[data-window]")) {
          if (link.getAttribute("href") === `#${target.id}`) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  for (const pane of panes()) current.observe(pane);

  // Every clock on the page tells the visitor's time.
  const tick = () => {
    const now = new Date();
    const time = [now.getHours(), now.getMinutes()].map((part) => String(part).padStart(2, "0")).join(":");
    for (const clock of root.querySelectorAll("[data-clock]")) clock.textContent = time;
  };
  tick();
  const clock = setInterval(tick, 10000);

  return () => {
    stop.abort();
    for (const observer of [seen, redrawn, current]) observer.disconnect();
    clearInterval(clock);
    clearInterval(typing);
  };
}
