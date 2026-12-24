"use client";

// What the application shown on this page does: its prices, its words, its bag, and its order
// form. The look's own script (motion.js) answers the light, the choices, and the tabs; it goes
// into a prompt and none of this does. It listens on the window, so that it runs after that
// script has answered a press.
import { useEffect } from "react";

function wire() {
  const listening = new AbortController(), { signal } = listening;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const bag: [name: string, price: string][] = [];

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
      const data = (event.target as Element).closest<HTMLElement>("button, a")?.dataset;
      if (!data) return;
      if (data.price) price();
      else if (data.add !== undefined) {
        bag.push([described(), find("[data-total]").textContent!]);
        fill();
        find<HTMLDialogElement>('dialog[data-name="bag"]').showModal();
      } else if (data.send !== undefined) send();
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
