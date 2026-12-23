import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { register } from "./register.mts";

let root: string;
const write = (path: string, text = "") => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};
const read = (path: string) => readFileSync(join(root, path), "utf8");
const run = (fixture: boolean) => register(pathToFileURL(`${root}/`), fixture);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "register-"));
  write("src/themes/toy-world/theme.ts");
  write("src/themes/toy-world/motion.js");
  write("src/themes/toy-world/scene.js");
  write("src/themes/object-stage/theme.ts");
  write("src/themes/object-stage/motion.js");
  write("src/themes/drafts/notes.txt");
  write("public/previews/toy-world-desktop.0a1b2c3d.mp4");
  write("public/previews/toy-world-desktop.0a1b2c3d.avif");
  write("public/previews/toy-world-mobile.99aabbcc.mp4");
  write("public/previews/toy-world-mobile.99aabbcc.avif");
  write("tests/fixtures/theme/theme.ts");
  write("tests/fixtures/theme/motion.js");
  write("tests/fixtures/theme/scene.js");
  write("tests/fixtures/theme/files/grain.webp", "grain");
  write("tests/fixtures/theme/previews/fixture-desktop.12345678.mp4", "video");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("the lists of themes", () => {
  it("hold every folder that has a theme.ts, and nothing of the fixture", () => {
    run(false);
    const list = read("src/themes/list.gen.ts");
    expect(list).toContain('from "./object-stage/theme"');
    expect(list).toContain('from "./toy-world/theme"');
    expect(list).not.toMatch(/drafts|fixture/);
    expect(existsSync(join(root, "src/app/frame/(themes)/fixture"))).toBe(false);
  });

  // A route of its own is what keeps a page from loading every other theme's typefaces.
  it("give each theme a page and a frame of its own, which import its typefaces alone", () => {
    run(false);
    const frame = read("src/app/frame/(themes)/toy-world/page.tsx");
    expect(frame).toContain('import "../../../../themes/toy-world/fonts";');
    expect(frame).toContain('import { Page } from "../../../../themes/toy-world/page";');
    expect(frame).not.toContain("object-stage");
    const page = read("src/app/(shell)/themes/(each)/object-stage/page.tsx");
    expect(page).toContain('import "../../../../../themes/object-stage/fonts";');
    expect(page).not.toContain("toy-world");
  });

  it("take a theme's routes away with its folder", () => {
    run(false);
    rmSync(join(root, "src/themes/toy-world"), { recursive: true });
    run(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/toy-world"))).toBe(false);
    expect(existsSync(join(root, "src/app/(shell)/themes/(each)/toy-world"))).toBe(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/object-stage/page.tsx"))).toBe(true);
  });

  it("fetch a theme's motion and scene each by itself, and no scene where there is none", () => {
    run(false);
    const modules = read("src/themes/modules.gen.ts");
    expect(modules).toContain('"toy-world": { motion: () => import("./toy-world/motion.js"), scene: () => import("./toy-world/scene.js") }');
    expect(modules).toContain('"object-stage": { motion: () => import("./object-stage/motion.js") }');
  });

  it("name the previews and stills of each view as they stand on disk", () => {
    run(false);
    expect(read("src/themes/previews.gen.ts")).toContain(
      '"toy-world": {"desktop":{"video":"/previews/toy-world-desktop.0a1b2c3d.mp4","still":"/previews/toy-world-desktop.0a1b2c3d.avif"},"mobile":{"video":"/previews/toy-world-mobile.99aabbcc.mp4","still":"/previews/toy-world-mobile.99aabbcc.avif"}}',
    );
  });

  it("hold the fixture, its files, and its previews only when asked", () => {
    run(true);
    expect(read("src/themes/list.gen.ts")).toContain('from "../../tests/fixtures/theme/theme"');
    expect(read("public/files/fixture/grain.webp")).toBe("grain");
    expect(existsSync(join(root, "public/previews/fixture-desktop.12345678.mp4"))).toBe(true);
    run(false);
    expect(existsSync(join(root, "public/files/fixture"))).toBe(false);
    expect(existsSync(join(root, "public/previews/fixture-desktop.12345678.mp4"))).toBe(false);
    expect(existsSync(join(root, "public/previews/toy-world-desktop.0a1b2c3d.mp4"))).toBe(true);
  });
});
