// What the results of a scene's run look like in the panel.
import { columns, list, type Make } from "./panel";
import { cells, rowName, type Report, type Row } from "./report";

export function sceneView(make: Make, { device, visit, rows, journey, scroll, unmeasured, notes }: Report): Node[] {
  const row = (each: Row) => {
    const name = make("th", rowName(each), make("small", [each.canvas, each.note].filter(Boolean).join(" · ")));
    name.scope = "row";
    if (each.failed) {
      const why = make("td", `not measured: ${each.failed}`);
      why.colSpan = 3;
      return make("tr", undefined, name, why);
    }
    const { rate, frame, gpu } = cells(each);
    return make("tr", undefined, name, make("td", rate), make("td", frame), make("td", gpu));
  };
  const table = make("table", undefined, columns(make, ["Scene at rest", "fps", "Frame ms", "Card ms"]), make("tbody", undefined, ...rows.map(row)));
  const wide = make("div", undefined, table);
  wide.className = "wide";
  return [
    make("h2", "What costs what"),
    ...(unmeasured ? [make("p", `Not measured: ${unmeasured}`)] : [make("p", "Times are in milliseconds: the middle one, then the one 1 frame in 20 took longer than."), wide]),
    ...(journey ? [make("h2", "One slow scroll"), list(make, journey)] : []),
    ...(scroll ? [make("p", scroll)] : []),
    make("h2", "What a visitor gets"),
    list(make, visit),
    make("h2", "This device"),
    list(make, device.map(([name, value]) => `${name}: ${value}`)),
    make("h2", "How to read the figures"),
    list(make, notes),
  ];
}
