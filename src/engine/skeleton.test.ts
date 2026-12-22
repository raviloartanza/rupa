import { describe, expect, it } from "vitest";
import { skeleton } from "./skeleton";

describe("skeleton of a rendered view", () => {
  it("keeps the structure and the hooks, and drops the words", () => {
    const html =
      '<header class="hero" data-enter="" id="top" aria-labelledby="t"><h1 class="title">Pocket money kids can squeeze</h1><p class="lead">$12 </p><input type="text" class="input" name="customer" value="Ada" placeholder="Name"/></header>';
    expect(skeleton(html).frame).toBe(
      [
        '<header class="hero" data-enter>',
        ' <h1 class="title">[5 words]</h1>',
        ' <p class="lead">[number]</p>',
        ' <input type="text" class="input">',
        "</header>",
      ].join("\n"),
    );
  });

  it("shows one of a run of alike siblings, and says how many more there are", () => {
    const row = (word: string) => `<li class="row"><span class="cell">${word}</span></li>`;
    const html = `<ul class="rows">${["a", "b", "c", "d"].map(row).join("")}<li class="row" data-last="">e</li></ul>`;
    expect(skeleton(html).frame).toBe(
      [
        '<ul class="rows">',
        ' <li class="row">',
        '  <span class="cell">[1 word]</span>',
        " </li>",
        " <!-- 3 more like it -->",
        ' <li class="row" data-last>[1 word]</li>',
        "</ul>",
      ].join("\n"),
    );
  });

  it("lifts each named part out, once, and marks its place", () => {
    const html =
      '<div class="app"><nav class="app-nav"><a class="app-link" href="#orders">Orders</a></nav><main><button type="button" class="button button-primary">New order</button></main></div>';
    const { frame, parts } = skeleton(html, { navigation: "app-nav", button: "button", footer: "app-footer" });
    expect(frame).toBe(
      ['<div class="app">', " <!-- navigation -->", " <main>", "  <!-- button -->", " </main>", "</div>"].join("\n"),
    );
    expect(parts.navigation).toBe(['<nav class="app-nav">', ' <a class="app-link" href="#">[1 word]</a>', "</nav>"].join("\n"));
    expect(parts.button).toBe('<button type="button" class="button button-primary">[2 words]</button>');
    expect(parts.footer).toBeUndefined();
  });

  it("keeps only the custom properties of a style, and no path data", () => {
    const html = '<span class="bar" style="--value:0.4;color:red" data-x="1"></span><svg class="line" viewBox="0 0 10 10"><path d="M0 0L10 10" class="p"></path></svg>';
    expect(skeleton(html).frame).toBe(
      ['<span class="bar" style="--value:0.4" data-x="1"></span>', '<svg class="line">', ' <path class="p"></path>', "</svg>"].join("\n"),
    );
  });
});
