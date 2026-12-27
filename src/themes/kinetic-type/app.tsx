"use client";

// What the application on this page does: a seat taken stays taken, on whichever day is shown,
// and is counted; the badge carries the name that is typed, and a press prints it on the next
// field. The look's own script (motion.js) turns the days and moves the letters; it goes into a
// prompt and none of this does.
import { useEffect } from "react";

/** What the badge carries until a name is typed, and its fields as they are said. */
const BADGE = "Make ready", PRINTED = ["paper", "colour", "ink"];
/** What the face of every pair draws: Latin letters, figures, spaces, and a few marks. */
const UNDRAWN = /[^\p{Script=Latin}\p{Nd} .'’&-]/gu;

function wire() {
  const listening = new AbortController(), { signal } = listening;
  const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

  window.addEventListener(
    "input",
    (event) => {
      const input = (event.target as Element).closest<HTMLInputElement>("[data-badge-name]");
      if (!input) return;
      const name = input.value.normalize("NFC").replace(UNDRAWN, "").replace(/ +/g, " ").trim() || BADGE;
      // Each word of a name takes its own line, and a long one is split over two where one line
      // would leave its letters more than five times as tall as they are wide. The faces are of one size.
      const faces = all("[data-proof] [data-word]"), words = name.split(" ").length;
      const { width, height } = faces[0].getBoundingClientRect();
      const lines = words < 4 && (words > 1 || height * name.length > width * 5) ? "2" : "1";
      for (const word of faces) {
        word.style.setProperty("--word-lines", lines);
        word.dataset.word = name.toUpperCase();
        word.querySelector(".sr")!.textContent = name;
      }
    },
    { signal },
  );
  // Under a thumb the keyboard takes the lower half of the window: the field goes to the top, so
  // that the card stands under it in sight.
  window.addEventListener(
    "focusin",
    (event) => {
      const input = (event.target as Element).closest("[data-badge-name]");
      if (!input || !matchMedia("(pointer: coarse)").matches) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => input.closest("label")!.scrollIntoView({ block: "start", behavior: calm ? "instant" : "smooth" }), 300);
    },
    { signal },
  );
  window.addEventListener(
    "click",
    (event) => {
      const card = (event.target as Element).closest("[data-badge-next]")?.closest<HTMLElement>("[data-proof]");
      if (card) {
        const next = (Number(card.dataset.at) + 1) % PRINTED.length;
        card.dataset.at = String(next);
        for (const said of all("[data-badge-said]")) said.textContent = `Badge printed on ${PRINTED[next]}`;
        return;
      }
      const seat = (event.target as Element).closest<HTMLButtonElement>("[data-seat]");
      if (!seat) return;
      const taken = seat.getAttribute("aria-pressed") !== "true";
      const id = seat.dataset.seat;
      for (const same of all(`[data-seat="${id}"]`)) same.setAttribute("aria-pressed", String(taken));
      for (const left of all(`[data-left="${id}"]`)) left.textContent = `${Number(left.textContent!.split(" ")[0]) + (taken ? -1 : 1)} left`;
      // The column of free seats further down, and its sum, say the same.
      for (const free of all(`[data-free="${id}"]`)) free.textContent = String(Number(free.textContent) + (taken ? -1 : 1));
      for (const sum of all("[data-free-all]")) sum.textContent = String(all("[data-free]").reduce((total, free) => total + Number(free.textContent), 0));
      const mine = new Set(all('[data-seat][aria-pressed="true"]').map((each) => each.dataset.seat)).size;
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
