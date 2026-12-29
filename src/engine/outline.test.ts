import { describe, expect, it } from "vitest";
import { outline } from "./outline";

describe("the outline of a rendered page", () => {
  it("writes one element a line, keeps the hooks, and drops the words", () => {
    const html =
      '<header class="hero" data-enter="true" id="top" aria-labelledby="t"><h1 class="title big">Pocket money kids can squeeze</h1><p class="lead">$12 </p><input type="text" class="input" name="customer" value="Ada" placeholder="Name"/><div class="actions"><button type="button" class="button">Go</button><a href="#top">Back up</a></div></header>';
    expect(outline(html).page).toBe(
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
    expect(outline(html).page).toBe('nav > ul.links > li > a.link "1w"');
  });

  it("shows one of a run of alike siblings, and says how the others differ", () => {
    const jar = (id: string, value: number) => `<li class="jar" data-jar="${id}"><span style="--value:${value};color:red">x</span></li>`;
    const html = `<ul class="jars">${jar("spend", 0.3)}${jar("save", 0.7)}${jar("give", 0.5)}<li class="jar last">e</li></ul>`;
    expect(outline(html).page).toBe(
      ["ul.jars", ' li.jar[data-jar=spend] > span{--value:0.3} "1w"', " (+2 more li.jar, data-jar: save, give)", ' li.jar.last "1w"'].join("\n"),
    );
  });

  it("counts siblings alike when only their spoken names differ, and apart when their state does", () => {
    const chip = (label: string, pressed: boolean) => `<button class="chip" type="button" aria-label="${label}" aria-pressed="${pressed}">x</button>`;
    expect(outline(`<div class="pile">${chip("a", true)}${chip("b", true)}${chip("c", false)}</div>`).page).toBe(
      [".pile", ' button.chip[aria-pressed=true] "1w"', " (+1 more button.chip)", ' button.chip[aria-pressed=false] "1w"'].join("\n"),
    );
  });

  it("writes one view of several that are built alike, though each has its own state and field", () => {
    const view = (field: string, off: string, pressed: [boolean, boolean]) =>
      `<section class="sheet" data-view="${field}" data-field="${field}"${off}><button type="button" data-to="0" aria-pressed="${pressed[0]}">a</button><button type="button" data-to="1" aria-pressed="${pressed[1]}">b</button></section>`;
    const html = `<div>${view("ground", "", [true, false])}${view("ink", ' data-off="" inert=""', [false, true])}</div>`;
    expect(outline(html, '.sheet[data-field="ink"] { } [data-view] { } [data-to] { } [data-off] { }').page).toBe(
      ["div", " section.sheet[data-view][data-field=ground]", "  button[data-to][aria-pressed=true] \"1w\"", "  button[data-to][aria-pressed=false] \"1w\"", " (+1 more section.sheet, data-field: ink)"].join("\n"),
    );
  });

  it("counts rows alike when they differ only inside a lifted part", () => {
    const row = (status: string) => `<tr class="row"><td><span class="status status-${status}" data-part="message">x</span></td></tr>`;
    const { page: frame } = outline(`<tbody>${row("new")}${row("packed")}</tbody>`);
    expect(frame).toBe(["tbody", " tr.row > td > <message>", " (+1 more tr.row)"].join("\n"));
  });

  it("lifts each core component out by its data-part, once, and marks its place", () => {
    const html =
      '<div class="app"><nav class="app-nav" data-part="navigation"><a class="app-link" data-part="link" href="#orders">Orders</a></nav><main><button type="button" class="button primary" data-part="button">New order</button><button type="button" class="button" data-part="button" disabled="">Old</button><div class="box" data-part="card">9</div></main></div>';
    const { page, parts } = outline(html);
    expect(page).toBe([".app", " <navigation>", " main", "  <button>", "  (+1 more <button>)", "  <card>"].join("\n"));
    expect(parts.navigation).toBe('nav.app-nav[data-part=navigation] > <link>');
    expect(parts.link).toBe('a.app-link[data-part=link] "1w"');
    expect(parts.button).toBe('button.button.primary[data-part=button] "2w"');
    expect(parts.card).toBe('.box[data-part=card] "#"');
    expect(parts.dialog).toBeUndefined();
  });

  it("keeps the states that stand on the page", () => {
    const html = '<form><input type="checkbox" checked="" data-part="checkbox"/><input type="text" aria-invalid="true" disabled=""/><details open=""><summary>x</summary></details></form>';
    const { parts, page } = outline(html);
    expect(parts.checkbox).toBe("input[type=checkbox][checked][data-part=checkbox]");
    expect(page).toContain("input[type=text][aria-invalid=true][disabled]");
    expect(page).toContain("details[open]");
  });

  it("carries no word of the page, in its text or in its attributes", () => {
    const html =
      '<main data-brand="Tidewright"><h1>Tidewright almanac</h1><img alt="Harbour at Dunmorrow" src="/x.webp"/><input type="search" placeholder="Find Dunmorrow" value="Skerrow" title="Skerrow Point"/><button type="button" aria-label="Read Tidewright" data-port="Dunmorrow">Skerrow</button></main>';
    const { page } = outline(html, ".x { } [data-port] { }");
    expect(page).not.toMatch(/Tidewright|Dunmorrow|Skerrow|Harbour|almanac|Find|Read/);
  });

  it("keeps symbols, and no path data", () => {
    const html = '<span class="coin">$</span><svg class="line" viewBox="0 0 10 10"><path d="M0 0L10 10" class="p"></path></svg>';
    expect(outline(html).page).toBe(['span.coin "$"', "svg.line > path.p"].join("\n"));
  });

  it("writes a drawing out whole, for what it shows is in its shapes", () => {
    const drawing = (d: string) => `<svg class="thing" data-drawing="" viewBox="0 0 10 10" aria-hidden="true"><path class="clay" d="${d}"></path><circle r="1"></circle></svg>`;
    const whole = (d: string) => `<svg class="thing" data-drawing="" viewBox="0 0 10 10" aria-hidden="true"><path class="clay" d="${d}"/><circle r="1"/></svg>`;
    expect(outline(`<div class="scene">${drawing("M0 0H9")}</div>`).page).toBe(`.scene > ${whole("M0 0H9")}`);
    // Two alike are said once; two that differ are both written.
    const { page: frame } = outline(`<div class="row">${drawing("M0 0H9")}${drawing("M0 0H9")}${drawing("M0 0V9")}</div>`, "");
    expect(frame).toBe([".row", ` ${whole("M0 0H9")}`, " (+1 more svg.thing)", ` ${whole("M0 0V9")}`].join("\n"));
  });

  it("says that a still is there and nothing of what it pictures, which is the theme's own subject", () => {
    const html = '<div class="stage" data-scene=""><svg class="still" data-still=""><g><path class="stem" d="M0 0H9"></path></g></svg></div>';
    expect(outline(html, ".stage > canvas ~ [data-still] {}").page).toBe(".stage[data-scene] > svg.still[data-still]");
  });

  // Nothing of a still is written, so nothing of it tells two siblings apart.
  it("counts siblings alike whatever their stills picture", () => {
    const row = (drawn: string) => `<li><svg data-still="">${drawn}</svg><b>One</b></li>`;
    expect(outline(`<ul>${row('<circle r="2"></circle>')}${row('<path d="M0 0"></path><path d="M1 1"></path>')}</ul>`).page).toBe(["ul", " li", "  svg[data-still]", '  b "1w"', " (+1 more li)"].join("\n"));
  });

  it("keeps only the hooks the theme's files read, and a value only where a selector names one", () => {
    const html =
      '<ul class="jars"><li class="jar" data-jar="one" data-note="x" data-label="Customer" data-filled="true" data-scene="true" style="--value:0.3;--spare:1"><i>x</i></li></ul>';
    const reads = '.jar[data-jar="two"] { height: var(--value); } .jar::before { content: attr(data-label); } root.dataset.filled = "";';
    expect(outline(html, reads).page).toBe('ul.jars > li.jar[data-jar=one][data-label][data-filled][data-scene]{--value:0.3} > i "1w"');
  });

  it("writes a part's name only where the theme's files read it, for its heading already says it", () => {
    const html = '<div class="track" data-part="progress"><b data-part="badge">x</b></div>';
    const { parts } = outline(html, ".bar [data-part='progress'] { }");
    expect(parts.progress).toBe(".track[data-part=progress] > <badge>");
    expect(parts.badge).toBe('b "1w"');
  });

  it("leaves a style element out: its words are no part of the page", () => {
    expect(outline('<main><style>.a { color: red }</style><p>Hello there</p></main>').page).toBe('main > p "2w"');
  });

  it("says how siblings differ only by the values it prints", () => {
    const item = (at: string) => `<li data-at="${at}" data-tone="${at}">x</li>`;
    expect(outline(`<ul>${item("1")}${item("2")}</ul>`, '[data-tone="2"] {}').page).toBe(
      ["ul", ' li[data-tone=1] "1w"', " (+1 more li, data-tone: 2)"].join("\n"),
    );
  });
});
