// The way through a theme's pages and its guide in Safari on iOS itself, on Apple's Simulator:
// every theme, from page to page by the dock's words, then, on its docs, every entry of the
// contents in turn, and some pressed quickly after one another, each coming to rest with its
// divider behind the contents bar and its heading 40 px below it; then from the gallery into a
// theme and back, and the gallery's own sheet, menus, and footer. After `npm run build`, on macOS:
//   node tests/ios/guide-way.mts
//   RUPA_IOS_SHARD=2/3 node tests/ios/guide-way.mts   every third theme, from the second
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";
import { boot, pause, record, safari, screenshot, warm } from "./simulator.mts";

const OUT = "test-results/ios";
const SITE = "http://127.0.0.1:3100";
const FRAME = ".carrier iframe";

/** One frame of the page: how far the place stands from where it is meant to, where the contents
    are, and how strongly the place is drawn. */
type Seen = { at: number; off: number; bar: string; strength: number };

/** In the frame: writes down, frame by frame, where the place asked for stands, from before the
    press until two seconds after the way it starts has ended. A press is heard as a click: a
    runner may be slow to hand it over. */
const FOLLOW = `
  const [id] = arguments;
  const target = document.getElementById(id), bar = document.querySelector(".guide-contents");
  // An entry rests with its band, the divider and two clear rows, behind the bar's lower edge. Its
  // heading follows 40 px on: what stands over it in the entry is the band and that much.
  const band = parseFloat(getComputedStyle(target).paddingTop) - 40;
  const walk = window.__walk = { frames: [], moves: [], done: false };
  const from = performance.now();
  let heard = 0, going = 0;
  if (!window.__counted) {
    window.__counted = true;
    const note = (word) => window.__walk.moves.push(Math.round(performance.now() - window.__walk.from) + " ms " + word);
    for (const name of ["scrollTo", "scrollBy"]) {
      const own = window[name].bind(window);
      window[name] = (...all) => {
        const before = scrollY, tall = document.documentElement.scrollHeight;
        own(...all);
        note(name + ": " + Math.round(before) + " to " + Math.round(scrollY) + " of " + tall);
      };
    }
    for (const type of ["touchstart", "pointerdown", "pointerup", "click"])
      addEventListener(type, () => {
        note(type);
        if (type === "click") window.__walk.heard = performance.now();
      }, { capture: true, passive: true });
  }
  walk.from = from;
  const look = () => {
    const now = performance.now(), box = target.getBoundingClientRect(), nav = bar.getBoundingClientRect();
    let strength = 1;
    for (let one = target; one; one = one.parentElement) strength *= Number(getComputedStyle(one).opacity);
    heard ||= walk.heard ? now : 0;
    if ("going" in document.documentElement.dataset) going = now;
    const off = box.top - (nav.bottom - band);
    walk.frames.push({ at: Math.round(now - from), off: Math.round(off * 10) / 10, bar: Math.round(nav.top) + " " + Math.round(nav.bottom), strength: Math.round(strength * 100) / 100 });
    if (window.__walk !== walk) return;
    if (heard ? now - heard < 2500 || now - going < 2000 : now - from < 30000) requestAnimationFrame(look);
    else walk.done = true;
  };
  look();
`;

/** At an entry, once the way is over: how far the lower edge of its divider stands below the
    contents bar, how far its heading does, and which entry the contents name. */
const ARRIVED = `
  const room = document.getElementById(arguments[0]), edge = document.querySelector(".guide-contents").getBoundingClientRect().bottom;
  return {
    divider: room.getBoundingClientRect().top + parseFloat(getComputedStyle(room, "::before").height) - edge,
    heading: room.querySelector("h3").getBoundingClientRect().top - edge,
    named: document.querySelector('.guide-lists a[aria-current="location"]')?.hash.slice(1),
  };
`;

/** A hand that never stops, on the top page and out of the way of what is read: it makes the
    recording hold a frame for every change the screen draws, so that a long gap between two of
    them is the simulator standing still, and no page. The compositor moves it by itself, whatever
    the page's own thread is busy with. */
const CLOCK = `
  const face = document.body.appendChild(document.createElement("div"));
  face.id = "walk-clock";
  face.style.cssText = "position:fixed;right:0;top:70%;width:32px;height:8px;background:#000;z-index:2147483647;pointer-events:none";
  const hand = face.appendChild(document.createElement("i"));
  hand.style.cssText = "display:block;width:8px;height:8px;background:#fff";
  hand.animate({ transform: ["translateX(0)", "translateX(24px)"] }, { duration: 300, iterations: Infinity, direction: "alternate" });
`;

/** In a page: presses what the selector names, and says what was in the way of it, if anything.
    By script: safaridriver's own finger, in this simulator, goes down and does not come up, which
    is a long press and no click. */
const PRESS = `
  const link = document.querySelector(arguments[0]), box = link.getBoundingClientRect();
  const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  const covered = at && link.contains(at) ? "" : "covered by " + (at ? at.tagName + " " + at.getAttribute("class") : "nothing");
  link.click();
  return covered;
`;

mkdirSync(OUT, { recursive: true });
const server = spawn("node", ["scripts/serve.mts"], { stdio: "inherit" });
for (let turn = 0; turn < 60; turn++) {
  await pause(1000);
  if (await fetch(SITE).then((reply) => reply.ok, () => false)) break;
}
const udid = boot();
await warm(udid, SITE);
const phone = await safari(udid);
const faults: string[] = [];

/** A picture of the screen, small enough to keep many. */
async function picture(path: string) {
  screenshot(udid, `${path}.png`);
  await sharp(`${path}.png`).resize({ width: 428 }).jpeg({ quality: 80 }).toFile(`${path}.jpg`);
  rmSync(`${path}.png`);
}

async function until(what: string, script: string) {
  for (let turn = 0; turn < 120; turn++) {
    if (await phone.run<boolean>(script)) return;
    await pause(500);
  }
  throw new Error(`${what} did not come`);
}

const up = () => until("the theme", `return !!document.querySelector("${FRAME}")?.contentDocument?.documentElement.hasAttribute("data-ready") && !!document.querySelector(".carrier[data-up]") && !document.querySelector(".veil:not([hidden])")`);

/** In the gallery's window, from here on: how dark it has been at the most, frame by frame. */
const WATCH_DARK = `
  window.__dark = 0;
  const look = () => {
    const veil = document.querySelector(".veil");
    if (veil && !veil.hidden) window.__dark = Math.max(window.__dark, Number(getComputedStyle(veil).opacity));
    requestAnimationFrame(look);
  };
  look();
`;

/** What is wrong with what was seen: the contents stand still, the place is at rest when all is
    over, and on a way of one press nothing is seen of it but where it was and where it goes. */
function judge(frames: Seen[], { contents, once }: { contents: boolean; once: boolean }) {
  const wrong: string[] = [];
  const near = (one: number, other: number) => Math.abs(one - other) <= 1;
  const [first] = frames, last = frames.at(-1)!;
  if (!near(last.off, 0)) wrong.push(`rests ${last.off}px off`);
  if (last.strength !== 1) wrong.push(`ends drawn at ${last.strength}`);
  const drawn = frames.filter((one) => one.strength > 0);
  if (once) {
    const between = drawn.find((one) => !near(one.off, first.off) && !near(one.off, 0));
    if (between) wrong.push(`seen ${between.off}px off at ${between.at} ms`);
    const arrived = near(first.off, 0) ? -1 : drawn.findIndex((one) => near(one.off, 0));
    const left = arrived < 0 ? undefined : drawn.slice(arrived).find((one) => !near(one.off, 0));
    if (left) wrong.push(`left its place again, to ${left.off}px off at ${left.at} ms`);
  }
  const bars = new Set(frames.map((one) => one.bar));
  if (contents && bars.size > 1) wrong.push(`the contents moved: ${[...bars].join(", ")}`);
  return wrong;
}

/** How many of the screen's own pixels stand above the page, which Safari starts under the
    status bar, and how wide the screen is in them. Read from a mark set well down the page: one at
    its very top Safari would take for the colour of its status bar. */
async function above() {
  const ratio = await phone.run<number>(`const mark = document.body.appendChild(document.createElement("div")); mark.id = "walk-mark";
    mark.style.cssText = "position:fixed;top:200px;left:0;right:0;height:12px;background:#f0f;z-index:2147483647";
    return devicePixelRatio`);
  await pause(1000);
  screenshot(udid, `${OUT}/mark.png`);
  await phone.run(`document.getElementById("walk-mark").remove()`);
  const { data, info } = await sharp(`${OUT}/mark.png`).raw().toBuffer({ resolveWithObject: true });
  rmSync(`${OUT}/mark.png`);
  for (let row = 0; row < info.height; row++) {
    const at = (row * info.width + Math.floor(info.width / 4)) * info.channels;
    if (data[at] > 200 && data[at + 1] < 60 && data[at + 2] > 200) return { pixels: row - 200 * ratio, width: info.width, ratio };
  }
  throw new Error("the page's own top is not to be found on the screen");
}

/** As long as one frame of the film is taken to have stood on the screen at the most: the
    clock's hand has the next one drawn far sooner, so what is longer is the screen standing
    still, whatever it showed. */
const STANDS = 100;

/** A film's own frames: how long each stood on the drawn screen, how much longer the screen
    stood still after it, and how much the grey varies within each band of rows given, next to
    nothing where a band is blank. */
function screened(film: string, bands: { top: number; height: number }[], width: number) {
  const wide = Math.round(width / 6) * 2;
  const scale = wide / width;
  // No more of each frame than the bands reach down to: a film of many frames is large.
  const tall = Math.ceil((Math.max(...bands.map(({ top, height }) => top + height)) * scale) / 2) * 2;
  const run = spawnSync(
    ffmpeg as unknown as string,
    ["-hide_banner", "-nostats", "-i", film, "-vf", `scale=${wide}:-2,crop=${wide}:${tall}:0:0,format=gray,showinfo`, "-fps_mode", "passthrough", "-f", "rawvideo", "-"],
    { maxBuffer: 1 << 30, timeout: 300_000 },
  );
  if (run.status !== 0) throw new Error(`ffmpeg: ${run.error?.message ?? run.stderr.toString().slice(-300)}`);
  const at = [...run.stderr.toString().matchAll(/pts_time:\s*([0-9.]+)/g)].map(([, time]) => Number(time) * 1000);
  const size = run.stdout.length / at.length;
  const spread = (grey: Uint8Array) => {
    let sum = 0, squares = 0;
    for (const one of grey) {
      sum += one;
      squares += one * one;
    }
    return Math.sqrt(Math.max(0, squares / grey.length - (sum / grey.length) ** 2));
  };
  return at.map((time, n) => {
    const lasts = (at[n + 1] ?? time) - time;
    return {
      held: Math.min(STANDS, lasts),
      still: Math.max(0, lasts - STANDS),
      spreads: bands.map(({ top, height }) => spread(run.stdout.subarray(n * size + Math.round(top * scale) * wide, n * size + Math.round((top + height) * scale) * wide))),
    };
  });
}

/** The longest the screen drew blank in one run, in milliseconds. */
const longest = (all: ReturnType<typeof screened>, blank: (spreads: number[]) => boolean) => {
  let run = 0, most = 0;
  for (const one of all) most = Math.max(most, (run = blank(one.spreads) ? run + one.held : 0));
  return Math.round(most);
};

/** The page's own account of a way: how long it kept the place unseen, over how many frames of
    its own, and how long of that its thread stood, which is what is over STANDS between two. */
function own(seen: Seen[]) {
  const gone = seen.findIndex((one) => one.strength === 0);
  if (gone < 0) return { unseen: 0, turns: 0, stood: 0 };
  const found = seen.findIndex((one, turn) => turn > gone && one.strength > 0);
  const back = found < 0 ? seen.length - 1 : found;
  let stood = 0;
  for (let turn = Math.max(1, gone); turn <= back; turn++) stood += Math.max(0, seen[turn].at - seen[turn - 1].at - STANDS);
  return { unseen: seen[back].at - seen[gone].at, turns: back - gone, stood };
}

/** One theme's walk. */
async function theme(slug: string) {
  const folder = `${OUT}/${slug}`;
  mkdirSync(folder, { recursive: true });
  // How long each step of the way in takes: where a run stops, it says at which one.
  const began = Date.now(), since = () => `after ${Math.round((Date.now() - began) / 1000)} s`;
  await phone.open(`${SITE}/themes/${slug}`);
  console.log(slug, "opened", since());
  await up();
  console.log(slug, "up", since());
  await pause(1000);
  console.log(slug, await phone.run<string>(`const w = document.querySelector("${FRAME}").contentWindow; return w.innerWidth + "x" + w.innerHeight + ", " + navigator.userAgent`));
  // How far apart the frames of the page come with everything moving.
  await phone.run(`
    const w = document.querySelector("${FRAME}").contentWindow, gaps = w.__gaps = [];
    let last = w.performance.now();
    const look = () => {
      const now = w.performance.now();
      gaps.push(Math.round(now - last));
      last = now;
      if (gaps.length < 12) w.requestAnimationFrame(look);
    };
    w.requestAnimationFrame(look);
  `);
  await pause(3000);
  console.log(slug, "ms between frames:", await phone.run<string>(`return document.querySelector("${FRAME}").contentWindow.__gaps.join(" ") || "none in 3 s"`), since());
  let count = 0, pictured = 0;
  // What moves by itself rests, as under the dock's Pause: the simulator draws a theme's scene in
  // software, which leaves a small runner no time for anything else. A way moves all the same.
  await phone.run(`document.querySelector("${FRAME}").contentWindow.postMessage({ type: "rupa:pause", paused: true }, location.origin)`);

  /** By the dock's icon to another of the theme's pages, and a picture of it as it stands. */
  async function turn(to: string) {
    // Drawn together, the dock shows the page in view alone: its icon opens it again.
    if (await phone.run<boolean>(`return !!document.querySelector(".dock[data-slim]")`)) {
      await phone.run(PRESS, ".dock .page-icon[aria-current]");
      await pause(1200);
    }
    const address = `/themes/${slug}${to === "landing" ? "" : `/${to}`}`;
    const covered = await phone.run<string>(PRESS, `.dock .page-icon[href="${address}"]`);
    await until(`the ${to} page of ${slug}`, `const inside = document.querySelector("${FRAME}").contentDocument;
      return location.pathname === "${address}" && !inside.querySelector('[data-page="${to}"]').hidden && !inside.documentElement.dataset.moving
        && document.querySelector('.dock .page-icon[aria-current]')?.getAttribute("href") === "${address}"`);
    await pause(1500);
    console.log(`${slug} page ${to}: ${covered ? `what was pressed was ${covered}` : "well"}`, since());
    if (covered) faults.push(`${slug} page ${to}: what was pressed was ${covered}`);
    await picture(`${folder}/page-${to}`);
  }
  const others = await phone.run<string[]>(`return [...document.querySelectorAll(".dock .page-icon")].slice(1).map((icon) => icon.getAttribute("href").split("/").at(-1))`);
  // Through them all and back to the first, then to the docs, which the walk is of.
  for (const to of [...others, "landing", "docs"]) await turn(to);
  await phone.enter(FRAME);
  await pause(2000);

  /** Presses, follows the place until it has rested two seconds, and judges what was seen. */
  async function press(label: string, id: string, css: string, how = { contents: true, once: true }) {
    await phone.run(FOLLOW, id);
    const covered = await phone.run<string>(PRESS, css);
    await pause(2000);
    await until("the way's end", `return window.__walk.done`);
    const frames = await phone.run<Seen[]>(`return window.__walk.frames`);
    const moves = await phone.run<string[]>(`return window.__walk.moves`);
    const wrong = judge(frames, how);
    const at = await phone.run<{ divider: number; heading: number; named?: string }>(ARRIVED, id);
    if (at.divider > -0.3) wrong.push(`its divider is seen ${at.divider}px below the bar`);
    if (Math.abs(at.heading - 40) > 1) wrong.push(`its heading stands ${at.heading}px below the bar`);
    if (at.named !== id) wrong.push(`the contents name ${at.named}`);
    const account = own(frames);
    if (label === "recorded") console.log(`${slug} recorded ${id}: the page had it unseen ${account.unseen} ms, ${account.turns} frames of its own, its thread standing for ${account.stood} ms of it`);
    if (!moves.some((one) => / (click|message)$/.test(one))) wrong.unshift("the press was never heard");
    if (covered) wrong.unshift(`what was pressed was ${covered}`);
    console.log(`${slug} ${label} ${id}: ${wrong.join("; ") || "well"} (${frames.length} frames)`);
    count++;
    if (wrong.length) {
      faults.push(`${slug} ${label} ${id}: ${wrong.join("; ")}`);
      // Every change of what was seen, and every scroll the page made, to read the way by.
      console.log(JSON.stringify(frames.filter((one, turn) => one.off !== frames[turn - 1]?.off || one.strength !== frames[turn - 1]?.strength || one.bar !== frames[turn - 1]?.bar)));
      console.log(moves.join("; "));
    }
    if (wrong.length && ++pictured <= 4) {
      await phone.leave();
      await picture(`${folder}/${String(count).padStart(2, "0")}-${label.replaceAll(" ", "-")}-${id}`);
      await phone.enter(FRAME);
    }
    return account.stood;
  }

  const groups = await phone.run<{ name: string; entries: string[] }[]>(`
    return [...document.querySelectorAll(".guide-contents-group")].map((group, at) => ({
      name: document.querySelectorAll(".guide-names a")[at].hash.slice(1),
      entries: [...group.querySelectorAll("a")].map((link) => link.hash.slice(1)),
    }));
  `);
  /** A link of the contents, brought into sight in its row, as a finger's swipe would. Its
      selector. */
  const reach = async (row: "names" | "lists", id: string) => {
    const css = `.guide-${row} a[href="#${id}"]`;
    await phone.run(
      `const link = document.querySelector(arguments[0]);
       let row = link.parentElement;
       while (row.scrollWidth <= row.clientWidth && row.parentElement) row = row.parentElement;
       const seen = row.getBoundingClientRect(), box = link.getBoundingClientRect();
       if (box.left < seen.left || box.right > seen.right) row.scrollLeft += box.left - seen.left - (seen.width - box.width) / 2;`,
      css,
    );
    await pause(200);
    return css;
  };

  for (const group of groups) {
    await press("group", group.name, await reach("names", group.name));
    for (const id of group.entries) await press("entry", id, await reach("lists", id));
  }
  // Quickly after one another: the last one is where it must end.
  const quick = groups.at(-1)!.entries.slice(0, 3);
  for (const id of quick.slice(0, -1)) await phone.run(PRESS, await reach("lists", id));
  await press("quickly", quick.at(-1)!, await reach("lists", quick.at(-1)!), { contents: true, once: false });

  /** Records a few long ways and reads the film: how long the screen drew nothing under the
      contents at the longest, and how long the page's own thread stood on the worst of the ways.
      Nothing where the simulator gives no recording. */
  async function filmed(name: string) {
    await phone.leave();
    const screen = await above();
    const nav = await phone.run<{ top: number; height: number }>(`
      const frame = document.querySelector("${FRAME}"), box = frame.contentDocument.querySelector(".guide-contents").getBoundingClientRect();
      return { top: frame.getBoundingClientRect().top + box.top, height: box.height };
    `);
    await phone.run(CLOCK);
    const film = `${folder}/${name}.mov`;
    const video = await record(udid, film);
    let stood = 0;
    try {
      await phone.enter(FRAME);
      for (const at of [0, groups.length - 1, 0])
        stood = Math.max(stood, await press("recorded", groups[at].name, await reach("names", groups[at].name)));
    } finally {
      // A recording left running would write for good, and the job's upload with it.
      await video.stop();
    }
    await phone.leave();
    await phone.run(`document.getElementById("walk-clock").remove()`);
    await phone.enter(FRAME);
    try {
      const rows = (top: number, height: number) => ({ top: screen.pixels + top * screen.ratio, height: height * screen.ratio });
      // The contents stand still through every way, so a frame without them is a layer that WebKit
      // has not drawn yet (WebKit 310087). Under them the page is faded out until the new place is
      // drawn, and a way that did not end by itself is landed by way.ts after two seconds. Only the
      // time in which the screen drew counts: a simulator that draws in software has stood still
      // for most of a second at a time, which is no fault of the page's.
      const shot = screened(film, [rows(nav.top, nav.height), rows(nav.top + nav.height + 8, 300)], screen.width);
      const usual = shot.map((one) => one.spreads[0]).toSorted((a, b) => a - b)[Math.floor(shot.length / 2)];
      const seen = { contents: longest(shot, ([bar]) => bar < usual / 3), under: longest(shot, ([, below]) => below < 4) };
      const still = Math.round(shot.reduce((sum, one) => sum + one.still, 0));
      console.log(`${slug} ${name}: ${shot.length} frames recorded, the screen still for ${still} ms; blank at the longest ${seen.contents} ms in the contents, ${seen.under} ms under them`);
      if (seen.contents) faults.push(`${slug}: the contents blank for ${seen.contents} ms in the recording`);
      keep(film, `${folder}/${name}.mp4`);
      return { under: seen.under, stood };
    } catch (error) {
      // Where the simulator gives no recording, the frame's own account is what there is.
      console.log(`${slug}: no recording to read, ${error instanceof Error ? error.message.split("\n")[0] : error}`);
    } finally {
      rmSync(film, { force: true });
    }
  }

  // What the screen shows of the contents over a few long ways, recorded. Not over the whole walk:
  // the simulator records at the screen's full size, which a small runner cannot keep up for long.
  const limit = 1500;
  let film = await filmed("way");
  // Nothing under the contents for too long, and the page's own thread stood for what is over: a
  // slow runner or a fault of ours, which a second recording tells apart, for ours comes again.
  // Where the thread ran and still nothing was drawn, the way itself waited: that needs no second.
  if (film && film.under > limit && film.stood >= film.under - limit) film = await filmed("way-again");
  if (film && film.under > limit) faults.push(`${slug}: nothing under the contents for ${film.under} ms of drawn screen in the recording, the page's thread standing for ${film.stood} ms`);

  await phone.leave();
}

/** From the gallery into a theme and back again, once, recorded where the simulator can. */
async function thereAndBack(slug: string) {
  const card = `a[href="/themes/${slug}"]`;
  await phone.open(SITE);
  await until("the gallery", `return document.readyState === "complete" && !!document.querySelector('${card}')`);
  // Built, so that the recording shows the way a visitor takes, with the room about the panel.
  await until("the gallery built", `return !!document.querySelector('.gallery[data-view="grid"], .gallery[data-view="canvas"][data-ready]')`);
  await pause(1000);
  const film = `${OUT}/there-and-back.mov`;
  const video = await record(udid, film);
  /** How dark it has been since this was last asked. */
  const darkest = () => phone.run<number>(`const most = window.__dark; window.__dark = 0; return most`);
  try {
    await phone.run(WATCH_DARK);
    await phone.run(PRESS, card);
    await up();
    const inward = await darkest();
    if (inward < 0.99) faults.push(`into ${slug}: the window was dark only to ${inward}`);
    await pause(1000);
    await phone.run(PRESS, `.dock a[aria-label="Back to the gallery"]`);
    await until("the gallery again", `return location.pathname === "/" && !document.querySelector(".theme-page") && !document.querySelector(".carrier iframe") && !document.querySelector(".veil:not([hidden])") && !!document.querySelector('${card}')`);
    const outward = await darkest();
    if (outward < 0.99) faults.push(`back from ${slug}: the window was dark only to ${outward}`);
    await pause(2000);
  } finally {
    // A recording left running would write for good, and the job's upload with it.
    await video.stop();
  }
  try {
    keep(film, `${OUT}/there-and-back.mp4`);
  } catch (error) {
    console.log(`there-and-back: no recording to keep, ${error instanceof Error ? error.message.split("\n")[0] : error}`);
  } finally {
    rmSync(film, { force: true });
  }
  console.log(`into ${slug} and back: done`);
}

/** The gallery's small sheet and its menus, "How it works" among them, each opened and closed,
    and its footer over a panel, with a picture of each. */
async function menus() {
  const folder = `${OUT}/menus`;
  mkdirSync(folder, { recursive: true });
  await phone.open(SITE);
  await until("the gallery", `return document.readyState === "complete" && !!document.querySelector(".nav-small")`);
  await pause(2000);
  /** Presses, says what did not come of it, and takes a picture. */
  async function step(label: string, css: string, well: string) {
    const covered = await phone.run<string>(PRESS, css);
    await pause(1200);
    const wrong = [covered && `what was pressed was ${covered}`, !(await phone.run<boolean>(well)) && "it did not come"].filter(Boolean).join("; ");
    console.log(`menus ${label}: ${wrong || "well"}`);
    if (wrong) faults.push(`menus ${label}: ${wrong}`);
    await picture(`${folder}/${label}`);
  }
  const open = (menu: string) => `
    const menu = document.querySelector("${menu}:popover-open");
    if (!menu) return false;
    const box = menu.getBoundingClientRect();
    return box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight + 1;`;
  const shut = `return !document.querySelector(".navbar :popover-open")`;
  await step("sheet-open", ".nav-small", `return document.querySelector(".navbar").dataset.open === "true"`);
  for (const menu of ["filter-kind", "filter-mood", "filter-tone", "how-menu", "mode-menu"]) {
    await step(`${menu}-open`, `[popovertarget="${menu}"]`, open(`#${menu}`));
    await step(`${menu}-closed`, `[popovertarget="${menu}"]`, shut);
  }
  // The footer's glass over a panel of the flat page.
  await phone.open(SITE);
  await until("the flat page", `return !!document.querySelector('.gallery[data-view="grid"]')`);
  await pause(1000);
  const glass = await phone.run<string>(`
    const foot = document.querySelector(".foot");
    // A panel that begins below the footer is brought up behind it.
    const panel = [...document.querySelectorAll(".themes .picture-box")].find((one) => one.getBoundingClientRect().top > foot.getBoundingClientRect().top);
    if (panel) scrollBy({ top: panel.getBoundingClientRect().top + 40 - foot.getBoundingClientRect().top, behavior: "instant" });
    const style = getComputedStyle(foot);
    const wrong = [];
    if (!(style.backdropFilter || style.webkitBackdropFilter || "").includes("blur")) wrong.push("it does not blur");
    // The row is inside the window and each link is under nothing. A fault says where things stand.
    const box = foot.getBoundingClientRect();
    const where = [box.left, box.top, box.right, box.bottom].map(Math.round).join(" ") + " in " + innerWidth + "x" + innerHeight
      + ", layout " + document.documentElement.clientWidth + "x" + document.documentElement.clientHeight
      + ", visual " + Math.round(visualViewport.width) + "x" + Math.round(visualViewport.height) + " at " + Math.round(visualViewport.offsetTop);
    if (box.left < 0 || box.right > innerWidth || box.bottom > innerHeight) wrong.push("it is not inside the window: " + where);
    for (const link of foot.querySelectorAll("a")) {
      const at = link.getBoundingClientRect();
      if (!link.contains(document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2))) wrong.push(link.textContent + " is not to be pressed");
    }
    return wrong.join(", ");`);
  console.log(`menus footer: ${glass || "well"}`);
  if (glass) faults.push(`menus footer: ${glass}`);
  await pause(1000);
  await picture(`${folder}/footer-over-a-panel`);
}

/** Keeps a recording as small as a phone's own width: the whole screen's is too large to keep. */
function keep(film: string, path: string) {
  execFileSync(ffmpeg as unknown as string, ["-loglevel", "error", "-i", film, "-vf", "scale=428:-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-fps_mode", "passthrough", path], { timeout: 300_000 });
}

/** Whatever goes wrong in one walk is told, and the next one is walked all the same. */
async function walk(name: string, way: () => Promise<void>) {
  await way().catch(async (error) => {
    console.log(`${name}: ${error instanceof Error ? error.stack : error}`);
    faults.push(`${name}: ${error instanceof Error ? error.message : error}`);
    screenshot(udid, `${OUT}/${name}-stopped.png`);
    await phone.leave().catch(() => {});
  });
}

// Each runner takes its share of the themes; the way in and back, and the gallery's menus, are
// the first one's.
const [shard, shards] = (process.env.RUPA_IOS_SHARD ?? "1/1").split("/").map(Number);
const slugs = readdirSync("src/themes", { withFileTypes: true })
  .filter((one) => one.isDirectory())
  .map((one) => one.name)
  .sort()
  .filter((_, at) => at % shards === shard - 1);
try {
  for (const slug of slugs) await walk(slug, () => theme(slug));
  if (shard === 1) {
    await walk("there-and-back", () => thereAndBack(slugs[0]));
    await walk("menus", menus);
  }
} finally {
  await phone.quit();
  server.kill();
}
console.log(faults.length ? `\n${faults.length} faults:\n${faults.join("\n")}` : "\nAll well.");
process.exitCode = faults.length ? 1 : 0;
