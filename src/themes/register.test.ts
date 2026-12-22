import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { themes } from ".";
import { folders, register } from "./register.mts";

describe("the themes of the gallery", () => {
  it("are the folders here, each under its own name", () => {
    expect(themes.map((theme) => theme.slug).sort()).toEqual(folders());
  });

  it("hang in the order each one's data gives, no two in one place", () => {
    const order = themes.map((theme) => theme.order);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(order.length);
  });
});

describe("registering", () => {
  const dir = mkdtempSync(join(tmpdir(), "themes-"));
  const root = pathToFileURL(`${dir}/`);
  afterAll(() => rmSync(dir, { recursive: true }));

  const list = () => readFileSync(new URL("list.gen.ts", root), "utf8");
  const add = (slug: string) => {
    mkdirSync(join(dir, slug));
    writeFileSync(join(dir, slug, "theme.ts"), "");
  };

  it("takes a theme by its folder alone, and leaves a folder with no theme in it", () => {
    add("paper");
    mkdirSync(join(dir, "notes"));
    register(root);
    expect(list()).toContain('from "./paper/theme"');
    expect(list()).not.toContain("notes");

    add("glass");
    register(root);
    for (const path of ["glass/theme", "paper/theme"]) expect(list()).toContain(`from "./${path}"`);
    const views = readFileSync(new URL("views.gen.ts", root), "utf8");
    for (const part of ["fonts", "landing", "slots"]) expect(views).toContain(`"./glass/${part}"`);
    const modules = readFileSync(new URL("modules.gen.ts", root), "utf8");
    for (const part of ["motion.js", "object.js"]) expect(modules).toContain(`import("./glass/${part}")`);
  });
});
