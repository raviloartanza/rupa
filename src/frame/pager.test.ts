import { describe, expect, it } from "vitest";
import type { Page } from "../engine/pages";
import { createPager, type Movement } from "./pager";

/** A frame's parts, with every build and every movement ended by hand. */
function frame(entry: Page = "landing", has: Page[] = ["landing", "dashboard", "docs"]) {
  const log: string[] = [];
  const builds: { page: Page; done: () => void; fail: () => void }[] = [];
  let end: () => void = () => {};
  const pager = createPager(entry, has, {
    prepare: (page) =>
      new Promise<void>((done, fail) => {
        log.push(`prepare ${page}`);
        builds.push({ page, done: () => done(), fail: () => fail(new Error()) });
      }),
    release: (page) => void log.push(`release ${page}`),
    move: (from, to) => {
      log.push(`move ${from} ${to}`);
      let over!: () => void;
      const done = new Promise<void>((resolve) => (over = resolve));
      end = over;
      const movement: Movement = { done, turn: () => void log.push("turn"), finish: () => (log.push("finish"), over()) };
      return movement;
    },
    left: (page) => void log.push(`left ${page}`),
    failed: (page) => void log.push(`failed ${page}`),
    say: (page) => void log.push(`say ${page}`),
  });
  const settle = () => new Promise((done) => setTimeout(done));
  return { pager, log, builds, settle, end: async () => (end(), await settle()), take: () => log.splice(0) };
}

describe("the way from one page of a theme to another", () => {
  it("begins once the new page is built, and ends with the page left behind given up", async () => {
    const { pager, builds, take, settle, end } = frame();
    pager.ask("dashboard");
    expect(take()).toEqual(["prepare dashboard"]);
    builds[0].done();
    await settle();
    expect(take()).toEqual(["move landing dashboard", "say dashboard"]);
    await end();
    expect(take()).toEqual(["left landing"]);
  });

  it("builds nothing for the page in view, which it says it is on, or for a page the theme has not", () => {
    const { pager, take } = frame("landing", ["landing", "docs"]);
    pager.ask("landing");
    pager.ask("dashboard");
    expect(take()).toEqual(["say landing"]);
  });

  it("leaves a build that is no longer wanted, and never moves to it", async () => {
    const { pager, builds, take, settle } = frame();
    pager.ask("dashboard");
    pager.ask("landing");
    expect(take()).toEqual(["prepare dashboard", "release dashboard", "say landing"]);
    builds[0].done();
    await settle();
    expect(take()).toEqual([]);
  });

  it("waits for the build of the latest asking, not of an earlier one of the same page", async () => {
    const { pager, builds, take, settle } = frame();
    pager.ask("dashboard");
    pager.ask("docs");
    pager.ask("dashboard");
    take();
    builds[0].done();
    await settle();
    expect(take()).toEqual([]);
    builds[2].done();
    await settle();
    expect(take()).toEqual(["move landing dashboard", "say dashboard"]);
  });

  it("can be turned back and forth while under way, and ends where it was last headed", async () => {
    const { pager, builds, take, settle, end } = frame();
    pager.ask("dashboard");
    builds[0].done();
    await settle();
    take();
    pager.ask("landing");
    expect(take()).toEqual(["turn", "say landing"]);
    pager.ask("dashboard");
    expect(take()).toEqual(["turn", "say dashboard"]);
    pager.ask("landing");
    take();
    await end();
    expect(take()).toEqual(["left dashboard"]);
    pager.ask("docs");
    expect(take()).toEqual(["prepare docs"]);
  });

  it("is ended at once for a third page, which is then built and moved to", async () => {
    const { pager, builds, take, settle } = frame();
    pager.ask("dashboard");
    builds[0].done();
    await settle();
    take();
    pager.ask("docs");
    await settle();
    expect(take()).toEqual(["finish", "left landing", "prepare docs"]);
    builds[1].done();
    await settle();
    expect(take()).toEqual(["move dashboard docs", "say docs"]);
  });

  it("goes to what was asked last once a way ends that was asked past", async () => {
    const { pager, builds, take, settle, end } = frame();
    pager.ask("docs");
    builds[0].done();
    await settle();
    take();
    pager.ask("docs");
    expect(take()).toEqual([]);
    await end();
    expect(take()).toEqual(["left landing"]);
  });

  it("says when a page could not be built", async () => {
    const { pager, builds, take, settle } = frame();
    pager.ask("dashboard");
    builds[0].fail();
    await settle();
    expect(take()).toEqual(["prepare dashboard", "failed dashboard"]);
  });
});
