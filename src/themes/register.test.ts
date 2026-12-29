import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { many } from "../../tests/fixtures/samples/many.mts";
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
  write("tests/fixtures/samples/samples.json", JSON.stringify([{ slug: "sample-one" }, { slug: "sample-two" }]));
  write("tests/fixtures/samples/previews/sample-one-desktop.0000000a.mp4", "one");
  write("tests/fixtures/samples/previews/sample-two-desktop.0000000b.mp4", "two");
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
    const layout = read("src/app/(shell)/themes/(each)/object-stage/layout.tsx");
    expect(layout).toContain('import "../../../../../themes/object-stage/fonts";');
    expect(layout).not.toContain("toy-world");
    expect(read("src/app/(shell)/themes/(each)/object-stage/page.tsx")).toContain('themeMetadata("object-stage")');
  });

  it("hand a frame its theme's specimens, where it has them, and give its guide an address of its own", () => {
    write("src/themes/toy-world/specimens.tsx");
    run(false);
    const frame = read("src/app/frame/(themes)/toy-world/page.tsx");
    expect(frame).toContain('import { specimens } from "../../../../themes/toy-world/specimens";');
    expect(frame).toContain('<FramePage slug="toy-world" Page={Page} specimens={specimens} />');
    const docs = read("src/app/frame/(themes)/toy-world/docs/page.tsx");
    expect(docs).toContain('<FramePage slug="toy-world" entry="docs" Page={Page} specimens={specimens} />');
    expect(read("src/app/(shell)/themes/(each)/toy-world/layout.tsx")).toContain('<ThemeRoute slug="toy-world" guide>');
    expect(read("src/app/(shell)/themes/(each)/toy-world/docs/page.tsx")).toContain('themeMetadata("toy-world", "docs")');
    // Where there is no guide there is no address of one, neither in the frame nor in the shell.
    expect(read("src/app/(shell)/themes/(each)/object-stage/layout.tsx")).toContain('<ThemeRoute slug="object-stage">');
    expect(existsSync(join(root, "src/app/(shell)/themes/(each)/object-stage/docs"))).toBe(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/object-stage/docs"))).toBe(false);
    expect(read("src/app/frame/(themes)/object-stage/page.tsx")).not.toContain("specimens");
  });

  it("give a theme with an application screen a frame of it, beside its page's, for the recorder alone", () => {
    write("src/themes/toy-world/screen.tsx");
    run(false);
    const frame = read("src/app/frame/(themes)/toy-world/screen/page.tsx");
    expect(frame).toContain('import "../../../../../themes/toy-world/fonts";');
    expect(frame).toContain('import { Screen } from "../../../../../themes/toy-world/screen";');
    expect(frame).toContain('<FramePage slug="toy-world" Page={Screen} />');
    expect(existsSync(join(root, "src/app/frame/(themes)/object-stage/screen"))).toBe(false);
    rmSync(join(root, "src/themes/toy-world/screen.tsx"));
    run(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/toy-world/screen"))).toBe(false);
  });

  it("give a theme with a dashboard a second page, in the shell and in the frame, and fetch each apart", () => {
    write("src/themes/toy-world/dashboard.tsx");
    write("src/themes/toy-world/specimens.tsx");
    run(false);
    const frame = read("src/app/frame/(themes)/toy-world/dashboard/page.tsx");
    expect(frame).toContain('import "../../../../../themes/toy-world/fonts";');
    expect(frame).toContain('import { Dashboard } from "../../../../../themes/toy-world/dashboard";');
    expect(frame).toContain('<FramePage slug="toy-world" entry="dashboard" Page={Dashboard} specimens={specimens} dashboard />');
    expect(read("src/app/frame/(themes)/toy-world/page.tsx")).toContain('<FramePage slug="toy-world" Page={Page} specimens={specimens} dashboard />');
    expect(read("src/app/(shell)/themes/(each)/toy-world/layout.tsx")).toContain('<ThemeRoute slug="toy-world" guide dashboard>');
    expect(read("src/app/(shell)/themes/(each)/toy-world/dashboard/page.tsx")).toContain('themeMetadata("toy-world", "dashboard")');
    const modules = read("src/themes/modules.gen.ts");
    expect(modules).toContain('pages: { landing: () => import("./toy-world/page").then((m) => m.Page), dashboard: () => import("./toy-world/dashboard").then((m) => m.Dashboard) }');
    expect(modules).not.toContain('import("./object-stage/page")');
    expect(existsSync(join(root, "src/app/frame/(themes)/object-stage/dashboard"))).toBe(false);
    expect(existsSync(join(root, "src/app/(shell)/themes/(each)/object-stage/dashboard"))).toBe(false);
    rmSync(join(root, "src/themes/toy-world/dashboard.tsx"));
    run(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/toy-world/dashboard"))).toBe(false);
    expect(existsSync(join(root, "src/app/(shell)/themes/(each)/toy-world/dashboard"))).toBe(false);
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

  it("fill the gallery with samples of the fixture only when asked", () => {
    run(true);
    expect(read("src/themes/list.gen.ts")).toContain('import { samples } from "../../tests/fixtures/samples/samples";');
    expect(read("src/themes/list.gen.ts")).toMatch(/, \.\.\.samples\.slice\(0, 2\)\];/);
    // A sample is the fixture under another name: its routes, modules, and files are the fixture's.
    expect(read("src/app/frame/(themes)/sample-two/page.tsx")).toContain('import "../../../../../tests/fixtures/theme/fonts";');
    expect(read("src/themes/modules.gen.ts")).toContain('"sample-one": { motion: () => import("../../tests/fixtures/theme/motion.js")');
    expect(read("public/files/sample-one/grain.webp")).toBe("grain");
    expect(read("public/previews/sample-two-desktop.0000000b.mp4")).toBe("two");
    expect(read("src/themes/previews.gen.ts")).toContain('"sample-one"');
    run(false);
    expect(read("src/themes/list.gen.ts")).not.toContain("sample");
    expect(read("src/themes/modules.gen.ts")).not.toContain("sample");
    expect(existsSync(join(root, "public/files/sample-one"))).toBe(false);
    expect(existsSync(join(root, "public/previews/sample-two-desktop.0000000b.mp4"))).toBe(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/sample-one"))).toBe(false);
  });

  it("can fill it with fewer samples, to see the gallery with few themes", () => {
    register(pathToFileURL(`${root}/`), true, 1);
    expect(read("src/themes/list.gen.ts")).toMatch(/\.\.\.samples\.slice\(0, 1\)\];/);
    expect(existsSync(join(root, "src/app/frame/(themes)/sample-one"))).toBe(true);
    expect(existsSync(join(root, "src/app/frame/(themes)/sample-two"))).toBe(false);
    expect(existsSync(join(root, "public/previews/sample-two-desktop.0000000b.mp4"))).toBe(false);
  });

  // The gallery is built for 100 themes (PRD, NFR-03): past its samples, a build shows them again.
  it("can fill it with more samples than there are, sharing their pictures under slugs of their own", () => {
    register(pathToFileURL(`${root}/`), true, 5);
    expect(read("src/themes/list.gen.ts")).toMatch(/\.\.\.samples\.slice\(0, 5\)\];/);
    expect(read("public/previews/sample-one-2-desktop.0000000a.mp4")).toBe("one");
    expect(read("public/previews/sample-two-2-desktop.0000000b.mp4")).toBe("two");
    expect(read("public/previews/sample-one-3-desktop.0000000a.mp4")).toBe("one");
    expect(read("public/files/sample-one-3/grain.webp")).toBe("grain");
    expect(read("src/themes/previews.gen.ts")).toContain('"sample-one-2": {"desktop":{"video":"/previews/sample-one-2-desktop.0000000a.mp4"}}');
    expect(existsSync(join(root, "src/app/(shell)/themes/(each)/sample-two-2/page.tsx"))).toBe(true);
    run(false);
    expect(existsSync(join(root, "public/previews/sample-one-3-desktop.0000000a.mp4"))).toBe(false);
    expect(existsSync(join(root, "public/files/sample-one-2"))).toBe(false);
    expect(existsSync(join(root, "src/app/frame/(themes)/sample-two-2"))).toBe(false);
  });

  it("leave what a build wrote beside the fixture's files, as a test run registers again", () => {
    run(true);
    write("public/files/fixture/motion.0a1b2c3d.js");
    run(true);
    expect(existsSync(join(root, "public/files/fixture/motion.0a1b2c3d.js"))).toBe(true);
    run(false);
    expect(existsSync(join(root, "public/files/fixture"))).toBe(false);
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

describe("the samples past their number", () => {
  const two = [
    { slug: "sample-one", name: "Northlight" },
    { slug: "sample-two", name: "Quire" },
  ];

  it("are the same again, each with a slug and a name of its own", () => {
    expect(many(two, 5).map(({ slug, name }) => `${slug}/${name}`)).toEqual(["sample-one/Northlight", "sample-two/Quire", "sample-one-2/Northlight 2", "sample-two-2/Quire 2", "sample-one-3/Northlight 3"]);
  });

  it("are never more than the gallery is built for", () => {
    expect(many(two, 500)).toHaveLength(100);
    expect(new Set(many(two, 500).map(({ slug }) => slug)).size).toBe(100);
  });
});
