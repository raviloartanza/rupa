"use client";

// What the application on this page does: a seat taken stays taken, on whichever day is shown,
// and is counted. The look's own script (motion.js) turns the days and moves the letters; it
// goes into a prompt and none of this does.
import { useEffect } from "react";

function wire() {
  const listening = new AbortController(), { signal } = listening;
  const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

  window.addEventListener(
    "click",
    (event) => {
      const seat = (event.target as Element).closest<HTMLButtonElement>(".seat[data-seat]");
      if (!seat) return;
      const taken = seat.getAttribute("aria-pressed") !== "true";
      const id = seat.dataset.seat;
      for (const same of all(`.seat[data-seat="${id}"]`)) same.setAttribute("aria-pressed", String(taken));
      for (const left of all(`[data-left="${id}"]`)) left.textContent = `${Number(left.textContent!.split(" ")[0]) + (taken ? -1 : 1)} left`;
      // The column of free seats further down, and its sum, say the same.
      for (const free of all(`[data-free="${id}"]`)) free.textContent = String(Number(free.textContent) + (taken ? -1 : 1));
      for (const sum of all("[data-free-all]")) sum.textContent = String(all("[data-free]").reduce((total, free) => total + Number(free.textContent), 0));
      const mine = new Set(all('.seat[aria-pressed="true"]').map((each) => each.dataset.seat)).size;
      for (const count of all("[data-seats]")) count.textContent = String(mine);
    },
    { signal },
  );
  return () => listening.abort();
}

export function App() {
  useEffect(() => wire(), []);
  return null;
}
