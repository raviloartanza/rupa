// What a stranger's agent gets: a page made only of a prompt's outline and tokens and of the
// stylesheet and script it has downloaded, with nothing of ours beside them. What makes the theme
// itself has to answer there.
import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { defaultLook } from "../../src/engine/look";
import { prompt } from "../../src/engine/prompt";
import { resolve } from "../../src/engine/resolve";
import { PART_TITLES, type Pattern } from "../../src/engine/types";
import { SITE_URL } from "../../src/site";
import { themes } from "../../src/themes";

type Block = { language: string; section: string; title: string; body: string };

/** The fenced blocks of a prompt, with the headings they stand under. */
function blocksOf(text: string): Block[] {
  const blocks: Block[] = [];
  let section = "", title = "", open: { language: string; lines: string[] } | null = null;
  for (const line of text.split("\n")) {
    const fence = /^```(\w*)$/.exec(line);
    if (open) {
      if (!fence) open.lines.push(line);
      else {
        blocks.push({ language: open.language, section, title, body: open.lines.join("\n") });
        open = null;
      }
    } else if (fence) open = { language: fence[1], lines: [] };
    else if (line.startsWith("## ")) [section, title] = [line.slice(3), ""];
    else if (line.startsWith("### ")) title = line.slice(4);
  }
  return blocks;
}

type Line = { text: string; kids: Line[] };

/** An outline as a tree, what is repeated said as often as the outline says. */
function treeOf(outline: string): Line[] {
  const root: Line = { text: "", kids: [] };
  const path = [root];
  for (const line of outline.split("\n")) {
    const depth = line.length - line.trimStart().length;
    path.length = depth + 1;
    const siblings = path[depth].kids;
    const more = /^\(\+(\d+) more (.+)\)$/.exec(line.trim());
    if (more) {
      const other = [...more[2].matchAll(/, (data-[\w-]+): ((?:(?!, data-)[^)])+)/g)].map(([, name, values]) => ({ name, values: values.split(", ") }));
      const first = siblings.at(-1)!;
      for (let i = 0; i < Number(more[1]); i++) {
        const copy = structuredClone(first);
        for (const { name, values } of other) copy.text = copy.text.replace(new RegExp(`\\[${name}=[^\\]]*\\]`), `[${name}=${values[i]}]`);
        siblings.push(copy);
      }
      continue;
    }
    const node: Line = { text: line.trim(), kids: [] };
    siblings.push(node);
    path.push(node);
  }
  return root.kids;
}

const words = (quoted: string) => quoted.replace(/^(\d+)w$/, (_, count) => "word ".repeat(Number(count)).trim()).replace(/^#$/, "12");
const VOID = new Set(["input", "img", "br", "hr"]);

/** The markup an agent writes from an outline, with the parts it names. */
function markupOf(lines: Line[], parts: Record<string, string>): string {
  const written = (segments: string[], kids: Line[]): string => {
    const [text, ...rest] = segments;
    const inside = () => (rest.length ? written(rest, kids) : markupOf(kids, parts));
    if (text.startsWith("<svg")) return text;
    const part = /^<([a-z]+)>$/.exec(text)?.[1];
    if (part) return markupOf(treeOf(parts[part]), parts);
    if (text.startsWith('"')) return words(text.slice(1, -1));
    const [, tag = "div", classes, hooks, said] = /^([a-zA-Z][\w-]*)?((?:\.[^.[{\s"]+)*)((?:\[[^\]]*\]|\{[^}]*\})*)(?:\s*"(.*)")?$/.exec(text)!;
    const attributes = [
      classes ? ` class="${classes.slice(1).split(".").join(" ")}"` : "",
      ...[...hooks.matchAll(/\[([^\]=]+)(?:=([^\]]*))?\]/g)].map(([, name, value = ""]) => ` ${name}="${value}"`),
      ...[...hooks.matchAll(/\{([^}]*)\}/g)].map(([, style]) => ` style="${style}"`),
    ].join("");
    return VOID.has(tag) ? `<${tag}${attributes}>` : `<${tag}${attributes}>${said === undefined ? "" : words(said)}${inside()}</${tag}>`;
  };
  return lines.map((line) => written(line.text.split(" > "), line.kids)).join("");
}

/** Each row of the prompt's table: the name a file is saved under, where it is, its size and SHA-256. */
const filesOf = (text: string) =>
  [...text.matchAll(/^\| `([^`]+)` \| (\S+) \| (\d+) \| `([0-9a-f]{64})` \|/gm)].map(([, name, address, size, sha256]) => ({ name, path: address.replace(SITE_URL, ""), size: Number(size), sha256 }));

/** A file as the agent downloads it, checked as the prompt says. */
async function download(page: Page, file: ReturnType<typeof filesOf>[number]) {
  const answer = await page.request.get(file.path);
  expect(answer.status(), file.path).toBe(200);
  const body = await answer.body();
  expect([body.length, createHash("sha256").update(body).digest("hex")], file.path).toEqual([file.size, file.sha256]);
  return body;
}

/** The words a user's project gives the hooks: what each sheet says, and which view each key turns to. */
const WORDS = ["STOCK", "ARRIVE", "LEAVE"];

async function build(page: Page, slug: string) {
  const theme = themes.find((one) => one.slug === slug)!;
  const pattern = (await (await page.request.get(`/patterns/${slug}.json`)).json()) as Pattern;
  const text = prompt(pattern, resolve(theme, defaultLook(theme)));
  const blocks = blocksOf(text);
  const files = filesOf(text);
  const taken = async (name: string) => (await download(page, files.find((file) => file.name === name)!)).toString("utf8");
  const css = [...blocks.filter((block) => block.section === "Tokens" && block.language === "css").map((block) => block.body), await taken(`${slug}.css`)];
  const script = await taken("motion.js");
  const parts = Object.fromEntries(Object.entries(PART_TITLES).map(([part, name]) => [part, blocks.find((block) => block.section === "Components" && block.title === name && !block.language)?.body ?? ""]));
  const outline = blocks.find((block) => block.section === "Layout" && block.body === pattern.outlines.page)!.body;

  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  // Nothing outside is asked for: the typeface is the one thing that would be.
  await page.route(/^https?:/, (route) => route.abort());
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css.join("\n")}</style><body>${markupOf(treeOf(outline), parts)}</body>`);
  await page.evaluate((words) => {
    for (const poster of document.querySelectorAll("[data-poster]")) {
      poster.setAttribute("data-at", "0");
      poster.querySelectorAll("[data-view]").forEach((view, at) => {
        view.querySelectorAll("[data-to]").forEach((key, to) => key.setAttribute("data-to", String(to)));
        view.querySelector("[data-word]")!.setAttribute("data-word", words[at]);
      });
    }
    document.querySelectorAll("[data-word='']").forEach((word, at) => word.setAttribute("data-word", words[at % words.length]));
  }, WORDS);
  await page.addScriptTag({ type: "module", content: `${script}\nwindow.move = move;\nwindow.theme = { mount: typeof mount === "function" ? mount : null };\nif (window.theme.mount) (window.theme.running = window.theme.mount(document.body)).start();\nwindow.theme.ready = true;` });
  await page.waitForFunction(() => (window as unknown as { theme?: { ready?: boolean } }).theme?.ready);
  return errors;
}

/** The letters the script has set in a sheet or a word, whatever their order in the page. */
const letters = (page: Page, holder: string) => page.locator(holder).evaluate((element) => [...(element.querySelector(".letters")?.textContent ?? "")].sort().join(""));
const sorted = (word: string) => [...word].sort().join("");
const shown = "[data-poster] [data-view]:not([inert])";

test.describe("a page made of a prompt and its files", () => {
  test.beforeEach(({ page }) => {
    test.skip(page.viewportSize()!.width !== 1440, "one size tells it");
  });

  for (const { slug } of themes) {
    test(`${slug}: every file its prompt names is served, of the size and SHA-256 given`, async ({ page }) => {
      const theme = themes.find((one) => one.slug === slug)!;
      const pattern = (await (await page.request.get(`/patterns/${slug}.json`)).json()) as Pattern;
      const files = filesOf(prompt(pattern, resolve(theme, defaultLook(theme))));
      expect(files.length).toBeGreaterThanOrEqual(pattern.files.length);
      for (const file of files) await download(page, file);
    });

    test(`${slug}: its script loads and mounts without an error`, async ({ page }) => {
      const errors = await build(page, slug);
      await page.waitForTimeout(500);
      expect(errors).toEqual([]);
    });
  }

  test("kinetic-type: the word is set, and a [data-to] turns the poster", async ({ page }) => {
    const errors = await build(page, "kinetic-type");
    await expect.poll(() => letters(page, shown)).toBe(sorted("STOCK"));
    await page.locator(`${shown} [data-to="1"]`).first().click();
    await expect(page.locator("[data-poster] [data-view]:not([data-off])")).toHaveCount(1);
    await expect.poll(() => letters(page, shown)).toBe(sorted("ARRIVE"));
    await expect(page.locator("[data-poster]")).toHaveAttribute("data-at", "1");
    expect(errors).toEqual([]);
  });

  test("kinetic-type: a changed data-word sets the word, on the poster and by itself", async ({ page }) => {
    const errors = await build(page, "kinetic-type");
    await expect.poll(() => letters(page, shown)).toBe(sorted("STOCK"));
    await page.locator(`${shown} [data-word]`).evaluate((word) => word.setAttribute("data-word", "PICK"));
    await expect.poll(() => letters(page, shown)).toBe(sorted("PICK"));
    const alone = page.locator(".setting [data-word]").first();
    await alone.scrollIntoViewIfNeeded();
    await alone.evaluate((word) => word.setAttribute("data-word", "PACK"));
    await expect.poll(() => alone.evaluate((word) => [...(word.querySelector(".letters")?.textContent ?? "")].sort().join(""))).toBe(sorted("PACK"));
    expect(errors).toEqual([]);
  });

  test("kinetic-type: the pointer weighs a letter", async ({ page }) => {
    const errors = await build(page, "kinetic-type");
    await expect.poll(() => letters(page, shown)).toBe(sorted("STOCK"));
    // At rest the word stands still, so what changes is the pointer's doing.
    await page.evaluate(() => (window as unknown as { theme: { running: { stop: () => void } } }).theme.running.stop());
    const styles = () => page.locator(shown).evaluate((sheet) => [...sheet.querySelectorAll(".letters span")].map((letter) => letter.getAttribute("style")).join("|"));
    await page.waitForTimeout(2500);
    const before = await styles();
    const word = (await page.locator(`${shown} [data-word]`).boundingBox())!;
    await page.mouse.move(word.x + word.width * 0.1, word.y + word.height / 2);
    await expect.poll(styles).not.toBe(before);
    expect(errors).toEqual([]);
  });

  test("kinetic-type: a change made through move() is measured with its figures already sized", async ({ page }) => {
    const errors = await build(page, "kinetic-type");
    const card = (figure: string) => `<a class="card" href="#"><b>${figure}</b></a>`;
    await page.evaluate((markup) => document.body.insertAdjacentHTML("beforeend", markup), `<div class="cards">${card("€0")}${card("€14,260")}</div>`);
    const short = () => page.locator(".cards b").first().evaluate((one) => parseFloat(getComputedStyle(one).fontSize));
    await expect.poll(() => page.locator(".cards b[data-sum]").count()).toBe(2);
    const sum = await short();
    // Read before anything else has run: what move() measures is what the reader gets.
    const after = await page.evaluate(() => {
      (window as unknown as { move: (change: () => void) => void }).move(() => document.querySelector(".cards .card:last-child")!.remove());
      return parseFloat(getComputedStyle(document.querySelector(".cards b")!).fontSize);
    });
    expect(after).toBeGreaterThan(sum);
    expect(errors).toEqual([]);
  });

  test("kinetic-type: a view mounted late is adopted, and one that leaves is let go", async ({ page }) => {
    const errors = await build(page, "kinetic-type");
    await expect.poll(() => letters(page, shown)).toBe(sorted("STOCK"));
    // As a framework changes its view: the old poster leaves the page, a new one comes.
    const old = await page.evaluateHandle((word) => {
      const old = document.querySelector("[data-poster]")!;
      const next = old.cloneNode(true) as HTMLElement;
      next.querySelectorAll(".letters").forEach((layer) => layer.remove());
      next.removeAttribute("data-drawn");
      next.querySelectorAll("[data-view]:not([data-off]) [data-word]").forEach((one) => one.setAttribute("data-word", word));
      old.replaceWith(next);
      return old;
    }, "DOCK");
    await expect.poll(() => letters(page, shown)).toBe(sorted("DOCK"));
    await expect.poll(() => old.evaluate((element) => element.querySelectorAll(".letters").length)).toBe(0);
    await page.locator(`${shown} [data-to="2"]`).first().click();
    await expect.poll(() => letters(page, shown)).toBe(sorted("LEAVE"));
    // A word by itself, mounted late.
    await page.evaluate(() => document.querySelector("main")!.insertAdjacentHTML("afterbegin", '<h2 class="word line" data-word="BAY" id="late"><span class="sr">Bay</span></h2>'));
    await expect.poll(() => letters(page, "#late")).toBe(sorted("BAY"));
    expect(errors).toEqual([]);
  });
});
