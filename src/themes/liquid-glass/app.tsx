"use client";

// What Rill does: its songs, their time, the queue, its own way for the drop's parts (path.ts), and
// the story below (story-moves.ts). The look's script (motion.js) moves the drop and answers every component; it goes into
// a prompt and none of this does. The liquid reads the song from the attributes of the element that
// holds it.
import { useEffect } from "react";
import { compose, type Laid } from "./path";
import { clock, SONGS } from "./songs";
import { story } from "./story-moves";

function wire() {
  const listening = new AbortController(), { signal } = listening;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const sea = find("[data-scene]"), seek = find<HTMLInputElement>("[data-seek]");
  const vein = find(".vein i");
  let current = 0, playing = true, frame = 0, shownAt = -1, turns = 0, run: Animation;
  /** The songs after this one, in the order they will come. */
  let order = SONGS.map((_, i) => i).slice(1);

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timing = (element: Element) => {
    const look = getComputedStyle(element);
    return { duration: parseFloat(look.getPropertyValue("--duration-quick")) / 2, easing: look.getPropertyValue("--ease-out") };
  };
  /** New words or a new drawing for an element: the old leave upwards, the new come from below. */
  const swap = (element: HTMLElement, fill: () => void) => {
    if (calm()) return fill();
    element.animate({ opacity: [1, 0], translate: ["0 0", "0 -0.35em"] }, { ...timing(element), fill: "forwards" }).finished.then((left) => {
      fill();
      left.cancel();
      element.animate({ opacity: [0, 1], translate: ["0 0.35em", "0 0"] }, timing(element));
    });
  };

  // Never before its start: a held clock may put an animation just made a moment back in time.
  const position = () => Math.max(0, (Number(run.currentTime ?? 0) - Number(run.effect!.getTiming().delay)) / 1000);
  const held = () => !playing || document.documentElement.hasAttribute("data-paused");
  /** Starts the song's time at `from` seconds. */
  const cue = (from: number) => {
    run?.cancel();
    // Round and round; for a visitor who asks for less motion, to the song's end and no further.
    run = vein.animate({ transform: ["scaleX(0)", "scaleX(1)"] }, { duration: SONGS[current].seconds * 1000, delay: -from * 1000, iterations: calm() ? 1 : Infinity, fill: "forwards" });
    turns = 0;
    shownAt = -1;
    if (held()) run.pause();
  };

  const shown = () => {
    const song = SONGS[current], at = position() % song.seconds;
    if (Math.floor(at) === shownAt) return;
    shownAt = Math.floor(at);
    seek.value = String(shownAt);
    seek.style.setProperty("--value", String(at / song.seconds));
    seek.setAttribute("aria-valuetext", `${clock(at)} of ${clock(song.seconds)}`);
    find("[data-at]").textContent = clock(at);
  };

  const tick = () => {
    // At its end the next one; a line that stops there, with none left, begins again.
    const done = run.playState === "finished";
    const passed = done ? 1 : Math.floor(position() / SONGS[current].seconds);
    if (passed > turns && !held()) {
      if (order.length) take(order[0]);
      else if (done) cue(0);
    }
    turns = passed;
    shown();
    frame = requestAnimationFrame(tick);
  };

  const play = (on: boolean) => {
    playing = on;
    sea.dataset.playing = String(on);
    if (held()) run.pause();
    else run.play();
    for (const button of document.querySelectorAll("[data-play]")) {
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", on ? "Pause" : "Play");
    }
  };

  /** Takes a song: the one that was playing joins the end of the queue. */
  const take = (next: number | undefined, back = false) => {
    if (next === undefined || next === current) return;
    const before = current;
    order = order.filter((song) => song !== next);
    if (back) order = [before, ...order];
    else order.push(before);
    current = next;
    cue(0);
    const song = SONGS[current];
    Object.assign(sea.dataset, { tempo: String(song.tempo), form: song.form, tones: song.tones });
    seek.max = String(song.seconds);
    find("[data-length]").textContent = clock(song.seconds);
    swap(find(".titles"), () => {
      find(".drop-title").textContent = song.title;
      find(".titles").style.setProperty("--letters", String(song.title.length));
      find(".drop-subtitle").replaceChildren(`${song.by} · ${song.record}`);
    });
    swap(find(".cover"), () => find(".cover").replaceChildren(coverOf(current)));
    swap(find("[data-queue]"), queue);
    find("[data-now-title]").textContent = song.title;
    find("[data-now-by]").textContent = `${song.by}, ${clock(song.seconds)}`;
    document.dispatchEvent(new CustomEvent("rill:queue", { detail: order }));
    shown();
  };

  /** One drawing of each cover, as the server made them, to be copied. */
  const coverOf = (song: number) => find("[data-covers]").children[song].cloneNode(true);
  const rows = [...document.querySelectorAll<HTMLElement>("[data-queue] li")];

  const queue = () => {
    find(".queue h2").textContent = order.length ? "Up next" : "Nothing up next";
    rows.forEach((row, i) => {
      // A song thrown off the string is out of the queue, which may then be short.
      row.hidden = i >= order.length;
      if (row.hidden) return;
      const of = order[i], song = SONGS[of], button = row.querySelector<HTMLElement>("[data-take]")!;
      button.dataset.take = String(of);
      button.querySelector(".row-art")!.replaceChildren(coverOf(of));
      button.querySelector("b")!.textContent = song.title;
      button.querySelector("small")!.textContent = song.by;
      button.querySelector(".time")!.textContent = clock(song.seconds);
    });
  };

  story(signal);
  document.addEventListener(
    "rill:order",
    (event) => {
      order = (event as CustomEvent<number[]>).detail;
      queue();
    },
    { signal },
  );
  // Rill's own way for the drop's parts, placed after the look's script has laid them.
  document.addEventListener("drop:laid", (event) => compose(event.target as HTMLElement, (event as CustomEvent<Laid>).detail), { signal });
  window.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("button");
      if (!button) return;
      const data = button.dataset;
      if (data.play !== undefined) play(!playing);
      else if (data.step) take(Number(data.step) > 0 ? order[0] : order[order.length - 1], Number(data.step) < 0);
      else if (data.take) {
        take(Number(data.take));
        play(true);
      }
    },
    { signal },
  );
  seek.addEventListener("input", () => (cue(Number(seek.value)), shown()), { signal });
  // A page held still by its frame holds the song's time too.
  const holding = new MutationObserver(() => (held() ? run.pause() : run.play()));
  holding.observe(document.documentElement, { attributeFilter: ["data-paused"] });
  cue(Number(seek.value));
  shown();
  frame = requestAnimationFrame(tick);
  return () => {
    listening.abort();
    holding.disconnect();
    run.cancel();
    cancelAnimationFrame(frame);
  };
}

export function App() {
  useEffect(wire, []);
  return null;
}
