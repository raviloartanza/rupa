"use client";

// What the application shown on this page does: its choices of finish and shade, its prices, its
// words, its bag and dialog, and its order form. The look's own script (motion.js) answers the
// light, the turn, and the tabs; it goes into a prompt and none of this does. It listens on the
// window, so that it runs after that script has answered a press.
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

  const send = () => {
    const email = find<HTMLInputElement>("[data-email]"), good = /^\S+@\S+\.\S+$/.test(email.value);
    email.setAttribute("aria-invalid", String(!good));
    document.getElementById(email.getAttribute("aria-describedby")!)!.hidden = good;
    if (good) find("[data-said]").textContent = find("[data-said]").dataset.said!;
    else email.focus();
  };

  /** A card's link: that shade, lit, at the top of the page. */
  const show = (shade: string) => {
    find(`button[data-shade="${shade}"]`).click();
    const light = find<HTMLInputElement>("[data-dimmer]");
    light.value = String(Math.max(70, Number(light.value)));
    light.dispatchEvent(new Event("input", { bubbles: true }));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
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
      } else if (data.open) find<HTMLDialogElement>(`dialog[data-name="${data.open}"]`).showModal();
      else if (data.close !== undefined) button.closest("dialog")!.close();
      else if (data.send !== undefined) send();
      else if (data.show) {
        event.preventDefault();
        show(data.show);
      }
    },
    { signal },
  );
  window.addEventListener("submit", (event) => event.preventDefault(), { signal });
  fill();
  return () => listening.abort();
}

export function App() {
  useEffect(wire, []);
  return null;
}
