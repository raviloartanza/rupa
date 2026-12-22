import { describe, expect, it } from "vitest";
import { skeleton } from "./skeleton";

describe("skeleton of a rendered view", () => {
  it("writes one element a line, keeps the hooks, and drops the words", () => {
    const html =
      '<header class="hero" data-enter="true" id="top" aria-labelledby="t"><h1 class="title big">Pocket money kids can squeeze</h1><p class="lead">$12 </p><input type="text" class="input" name="customer" value="Ada" placeholder="Name"/><div class="actions"><button type="button" class="button">Go</button><a href="#top">Back up</a></div></header>';
    expect(skeleton(html).frame).toBe(
      [
        "header.hero[data-enter]",
        ' h1.title.big "5w"',
        ' p.lead "#"',
        " input.input[type=text]",
        " .actions",
        '  button.button "1w"',
        '  a "2w"',
      ].join("\n"),
    );
  });

  it("joins an only child to its parent's line", () => {
    const html = '<nav><ul class="links"><li><a class="link" href="#a">Jars</a></li></ul></nav>';
    expect(skeleton(html).frame).toBe('nav > ul.links > li > a.link "1w"');
  });

  it("shows one of a run of alike siblings, and says how the others differ", () => {
    const jar = (id: string, value: number) => `<li class="jar" data-jar="${id}"><span style="--value:${value};color:red">x</span></li>`;
    const html = `<ul class="jars">${jar("spend", 0.3)}${jar("save", 0.7)}${jar("give", 0.5)}<li class="jar last">e</li></ul>`;
    expect(skeleton(html).frame).toBe(
      ["ul.jars", ' li.jar[data-jar=spend] > span{--value:0.3} "1w"', " (+2 more li.jar, data-jar: save, give)", ' li.jar.last "1w"'].join("\n"),
    );
  });

  it("counts siblings alike when only their spoken names differ, and apart when their state does", () => {
    const chip = (label: string, pressed: boolean) => `<button class="chip" type="button" aria-label="${label}" aria-pressed="${pressed}">x</button>`;
    expect(skeleton(`<div class="pile">${chip("a", true)}${chip("b", true)}${chip("c", false)}</div>`).frame).toBe(
      [".pile", ' button.chip[aria-pressed=true] "1w"', " (+1 more button.chip)", ' button.chip[aria-pressed=false] "1w"'].join("\n"),
    );
  });

  it("counts rows alike when they differ only inside a lifted part", () => {
    const row = (status: string) => `<tr class="row"><td><span class="status status-${status}">x</span></td></tr>`;
    const { frame } = skeleton(`<tbody>${row("new")}${row("packed")}</tbody>`, { status: "status" });
    expect(frame).toBe(["tbody", " tr.row > td", "  <status>", " (+1 more tr.row)"].join("\n"));
  });

  it("leaves out an empty slot, which holds only one theme's decoration", () => {
    const html = '<div class="bar"><span class="slot slot-bar"></span><p>x</p></div><div class="slot slot-empty"><i></i></div>';
    expect(skeleton(html).frame).toBe([".bar > p \"1w\"", ".slot.slot-empty > i"].join("\n"));
  });

  it("lifts each named part out, once, and marks its place", () => {
    const html =
      '<div class="app"><nav class="app-nav"><a class="app-link" href="#orders">Orders</a></nav><main><button type="button" class="button button-primary">New order</button><div class="card figure">9</div></main></div>';
    const { frame, parts } = skeleton(html, { navigation: "app-nav", button: "button", figure: "figure", card: "card", footer: "app-footer" });
    expect(frame).toBe([".app", " <navigation>", " main", "  <button>", "  <figure, card>"].join("\n"));
    expect(parts.navigation).toBe('nav.app-nav > a.app-link "1w"');
    expect(parts.button).toBe('button.button.button-primary "2w"');
    expect(parts.figure).toBe('.card.figure "#"');
    expect(parts.card).toBe(parts.figure);
    expect(parts.footer).toBeUndefined();
  });

  it("keeps symbols, and no path data", () => {
    const html = '<span class="coin">$</span><svg class="line" viewBox="0 0 10 10"><path d="M0 0L10 10" class="p"></path></svg>';
    expect(skeleton(html).frame).toBe(['span.coin "$"', "svg.line > path.p"].join("\n"));
  });

  it("writes a drawing out whole, for what it shows is in its shapes", () => {
    const drawing = (d: string) => `<svg class="thing" data-drawing="" viewBox="0 0 10 10" aria-hidden="true"><path class="clay" d="${d}"></path><circle r="1"></circle></svg>`;
    const whole = (d: string) => `<svg class="thing" data-drawing="" viewBox="0 0 10 10" aria-hidden="true"><path class="clay" d="${d}"/><circle r="1"/></svg>`;
    expect(skeleton(`<div class="scene">${drawing("M0 0H9")}</div>`).frame).toBe(`.scene > ${whole("M0 0H9")}`);
    // Two alike are said once; two that differ are both written.
    const { frame } = skeleton(`<div class="row">${drawing("M0 0H9")}${drawing("M0 0H9")}${drawing("M0 0V9")}</div>`, {}, "");
    expect(frame).toBe([".row", ` ${whole("M0 0H9")}`, " (+1 more svg.thing)", ` ${whole("M0 0V9")}`].join("\n"));
  });

  it("names a repeated part by the marks of its place", () => {
    const html = '<div class="row"><button type="button" class="button">a</button><button type="button" class="button">b</button></div>';
    expect(skeleton(html, { button: "button" }).frame).toBe([".row", " <button>", " (+1 more <button>)"].join("\n"));
  });

  it("keeps only the hooks the theme's files read, and a value only where a selector names one", () => {
    const html =
      '<ul class="jars"><li class="jar" data-jar="one" data-note="x" data-label="Customer" data-filled="true" data-object="true" style="--value:0.3;--spare:1"><i>x</i></li></ul>';
    const reads = '.jar[data-jar="two"] { height: var(--value); } .jar::before { content: attr(data-label); } root.dataset.filled = "";';
    expect(skeleton(html, {}, reads).frame).toBe('ul.jars > li.jar[data-jar=one][data-label][data-filled][data-object]{--value:0.3} > i "1w"');
  });

  it("says how siblings differ only by the values it prints", () => {
    const item = (at: string) => `<li data-at="${at}" data-tone="${at}">x</li>`;
    expect(skeleton(`<ul>${item("1")}${item("2")}</ul>`, {}, '[data-tone="2"] {}').frame).toBe(
      ["ul", ' li[data-tone=1] "1w"', " (+1 more li, data-tone: 2)"].join("\n"),
    );
  });
});
