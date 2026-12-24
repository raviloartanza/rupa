// What the results of the gallery's run look like in the panel.
import { detail, figures, type GalleryReport, type Measured } from "./gallery-report";
import { columns, list, type Make } from "./panel";

export function galleryView(make: Make, { once, device, visit, rows, notes }: GalleryReport): Node[] {
  // Two lines of the table for a row: its figures, then all else across the whole width,
  // which a phone has room for.
  const row = (each: Measured) => {
    const name = make("th", each.name);
    name.scope = "row";
    if (each.failed !== undefined) {
      const why = make("td", `not measured: ${each.failed}`);
      why.colSpan = 3;
      return [make("tr", undefined, name, why)];
    }
    const head = make("tr", undefined, name, make("td", String(Math.round(each.rate))), make("td", figures(each.frame)), make("td", String(each.late.late)));
    head.className = "head";
    const rest = make("td", detail(each).join(" · "));
    rest.colSpan = 4;
    const more = make("tr", undefined, rest);
    more.className = "detail";
    return [head, more];
  };
  const table = make("table", undefined, columns(make, ["Row", "fps", "Frame ms", "Late"]), make("tbody", undefined, ...rows.flatMap(row)));
  const wide = make("div", undefined, table);
  wide.className = "wide";
  return [
    make("h2", "What costs what"),
    make("p", "Frame times are in milliseconds: the middle one, then the one 1 frame in 20 took longer than."),
    wide,
    make("h2", "Once"),
    list(make, once),
    make("h2", "What a visitor gets"),
    list(make, visit),
    make("h2", "This device"),
    list(make, device.map(([name, value]) => `${name}: ${value}`)),
    make("h2", "How to read the figures"),
    list(make, notes),
  ];
}
