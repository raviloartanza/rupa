"use client";

// What the application shown on this page does: its choices of finish and shade, its prices, its
// words, and its bag. The look's own script (motion.js) answers the light, the turn, and every
// component; it goes into a prompt and none of this does. It listens on the window, so that it
// runs after that script has answered a press.
import { useEffect } from "react";

function wire() {
  const listening = new AbortController(), { signal } = listening;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const bag: [name: string, price: string][] = [];

  /** A finish or a shade: the pressed one of its group, and the stage's, which the scene reads. */
  const choose = (button: HTMLElement) => {
    for (const other of button.parentElement!.children) other.setAttribute("aria-pressed", String(other === button));
    const kind = button.dataset.finish ? "finish" : "shade";
    find("[data-scene]").dataset[kind] = button.dataset[kind];
  };
  const chosen = (kind: "finish" | "shade") => find(`button[data-${kind}][data-price][aria-pressed="true"]`).dataset;
  const described = () => `${chosen("finish").words}, ${chosen("shade").words!.toLowerCase()} shade`;
  const price = () => {
    find("[data-total]").textContent = `€${Number(chosen("finish").price) + Number(chosen("shade").price)}`;
    find("[data-chosen]").textContent = described();
  };

  const made = (tag: string, words: string) => Object.assign(document.createElement(tag), { textContent: words });
  const fill = () => {
    find("[data-bag]").replaceChildren(
      ...bag.map(([name, cost]) => {
        const row = made("li", "");
        row.append(made("span", name), made("span", cost));
        return row;
      }),
    );
    find("[data-none]").hidden = bag.length > 0;
    find("[data-count]").textContent = String(bag.length);
  };

  window.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("button, a");
      if (!button) return;
      const data = button.dataset;
      if (data.price) {
        choose(button);
        price();
      }
      else if (data.add !== undefined) {
        bag.push([described(), find("[data-total]").textContent!]);
        fill();
        find<HTMLDialogElement>('dialog[data-name="bag"]').showModal();
      }
    },
    { signal },
  );
  // The room's dialog leaves the column while it is over the page: its place is kept, so that
  // nothing under the scrim moves, and it travels from there to the middle, one body that never
  // goes out on the way. Told first, before the look's script takes it up.
  window.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>('.room-stage [data-open="ticket"]');
      const dialog = button?.parentElement!.querySelector("dialog");
      if (!button || !dialog?.open || dialog.matches(":modal")) return;
      const stack = button.parentElement!, from = dialog.getBoundingClientRect(); // before its place is padded
      stack.style.paddingTop = `${dialog.offsetHeight + parseFloat(getComputedStyle(stack).rowGap)}px`;
      stack.dataset.away = "";
      requestAnimationFrame(() => travel(dialog, from)); // before the first picture of it over the page
    },
    { signal, capture: true },
  );
  // The dialog that stands in the guide goes back to its place once it is put away. A close is
  // told late, so one that has been opened again since is left alone.
  window.addEventListener(
    "close",
    (event) => {
      const dialog = event.target as HTMLDialogElement;
      if (dialog.dataset.name !== "ticket" || dialog.open) return;
      dialog.open = true;
      dialog.parentElement!.style.paddingTop = "";
      delete dialog.parentElement!.dataset.away;
    },
    { signal, capture: true },
  );
  // A dialog's own form closes it; any other has nowhere to go.
  window.addEventListener("submit", (event) => (event.target as HTMLFormElement).method !== "dialog" && event.preventDefault(), { signal });
  fill();
  return () => listening.abort();
}

/** Moves what now stands somewhere else from where it stood. */
function travel(dialog: HTMLElement, from: DOMRect) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const to = dialog.getBoundingClientRect(), look = getComputedStyle(dialog);
  dialog.animate(
    { translate: [`${from.left - to.left}px ${from.top - to.top}px`, "0 0"] },
    { duration: parseFloat(look.getPropertyValue("--duration-move")), easing: look.getPropertyValue("--ease-out") },
  );
}

export function App() {
  useEffect(wire, []);
  return null;
}
