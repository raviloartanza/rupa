// What the measuring page shows: how far it is, then the figures and the button that copies
// them. It stands in a shadow tree, so that no theme's styles reach it, and in a modal dialog,
// so that no press reaches the scene. Only the measuring page loads this.
import { cells, rowName, type Report, type Row } from "./report";

const STYLE = `
:host { all: initial; }
dialog { box-sizing: border-box; position: fixed; inset: auto 0 0 0; margin: 0 auto; width: min(34rem, 100%); max-width: 100%; max-height: 100%; overflow: auto; overscroll-behavior: contain;
  border: 1px solid #555; border-radius: 12px 12px 0 0; padding: 16px; background: #fff; color: #111; font: 16px/1.45 system-ui, sans-serif; }
dialog::backdrop { background: transparent; }
dialog[data-state="measuring"] { touch-action: none; }
dialog[data-state="results"] { inset: 0; width: 100%; height: 100%; border: 0; border-radius: 0; }
.page { max-width: 52rem; margin: 0 auto; }
h1 { font-size: 1.25rem; margin: 0 0 8px; }
h2 { font-size: 1rem; margin: 24px 0 8px; }
p, ul { margin: 0 0 8px; }
ul { padding-left: 1.2rem; }
progress { width: 100%; height: 10px; accent-color: #111; }
button { display: block; box-sizing: border-box; width: 100%; min-height: 48px; margin: 12px 0 0; border: 2px solid #111; border-radius: 8px; font: 600 1rem system-ui, sans-serif; background: #111; color: #fff; cursor: pointer; }
button:focus-visible, textarea:focus-visible { outline: 3px solid #1a5fd0; outline-offset: 2px; }
/* The heading takes focus to be read out, not to be pressed: it wears no ring. */
h1:focus { outline: none; }
textarea { box-sizing: border-box; width: 100%; height: 14rem; margin-top: 8px; font: 16px/1.4 ui-monospace, monospace; }
table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
th, td { border-bottom: 1px solid #ccc; padding: 6px 4px; text-align: right; vertical-align: top; }
th:first-child, td:first-child { text-align: left; padding-left: 0; }
tbody th { font-weight: 600; }
th small { display: block; font-weight: 400; color: #555; }
.wide { overflow-x: auto; }
`;

export function createPanel(page: Document = document) {
  const host = page.createElement("div");
  host.dataset.measure = "";
  const root = host.attachShadow({ mode: "open" });

  const make = <K extends keyof HTMLElementTagNameMap>(name: K, text?: string, ...children: Node[]) => {
    const element = page.createElement(name);
    if (text !== undefined) element.textContent = text;
    element.append(...children);
    return element;
  };
  const list = (items: string[]) => make("ul", undefined, ...items.map((item) => make("li", item)));

  const dialog = make("dialog");
  const heading = make("h1");
  heading.id = "title";
  heading.tabIndex = -1;
  heading.autofocus = true;
  dialog.setAttribute("aria-labelledby", heading.id);
  root.append(make("style", STYLE), dialog);
  page.body.append(host);

  // A press of Escape closes a dialog whatever is said: it is opened again.
  let gone = false;
  const open = () => {
    if (!gone && !dialog.open) dialog.showModal();
  };
  dialog.addEventListener("close", open);

  const show = (state: string, title: string, ...children: Node[]) => {
    dialog.dataset.state = state;
    heading.textContent = title;
    // Not a `main`: the theme's page behind has its own.
    const column = make("div", undefined, heading, ...children);
    column.className = "page";
    dialog.replaceChildren(column);
    open();
  };

  const again = () => {
    const button = make("button", "Start again");
    button.type = "button";
    // A new page is the only clean start: a fresh scene, judge, and first frame.
    button.addEventListener("click", () => location.reload());
    return button;
  };

  const bar = make("progress");
  const status = make("p");
  status.setAttribute("aria-live", "polite");

  return {
    /** How far the run is, from 0 to 1, and what it is at. */
    progress(done: number, what: string) {
      if (dialog.dataset.state !== "measuring") {
        bar.setAttribute("aria-label", "How far the run is");
        show("measuring", "Measuring this scene", make("p", "Keep this tab in front and leave the window as it is: under a minute."), bar, status);
      }
      bar.max = 1;
      bar.value = done;
      status.textContent = what;
    },
    spoiled(why: string) {
      show("results", "The run was spoiled", make("p", `${why} The figures would be wrong, so there are none.`), again());
      heading.focus();
    },
    stopped(title: string, why: string) {
      show("results", title, make("p", why), again());
      heading.focus();
    },
    results({ device, visit, rows, unmeasured, notes }: Report, text: string) {
      const copy = make("button", "Copy results");
      copy.type = "button";
      const said = make("p");
      said.setAttribute("aria-live", "polite");
      const shown = make("div");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(text);
          said.textContent = "Copied. Paste it into your message.";
        } catch {
          const area = make("textarea", text);
          area.readOnly = true;
          area.setAttribute("aria-label", "The results as text");
          shown.replaceChildren(area);
          area.focus();
          area.select();
          said.textContent = "This browser refused the clipboard. The text below is selected: copy it by hand.";
        }
      });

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
      const columns = ["Scene at rest", "fps", "Frame ms", "Card ms"].map((name) => {
        const cell = make("th", name);
        cell.scope = "col";
        return cell;
      });
      const table = make("table", undefined, make("thead", undefined, make("tr", undefined, ...columns)), make("tbody", undefined, ...rows.map(row)));
      const wide = make("div", undefined, table);
      wide.className = "wide";
      show(
        "results",
        "Results",
        copy,
        said,
        shown,
        make("h2", "What costs what"),
        ...(unmeasured ? [make("p", `Not measured: ${unmeasured}`)] : [make("p", "Times are in milliseconds: the middle one, then the one 1 frame in 20 took longer than."), wide]),
        make("h2", "What a visitor gets"),
        list(visit),
        make("h2", "This device"),
        list(device.map(([name, value]) => `${name}: ${value}`)),
        make("h2", "How to read the figures"),
        list(notes),
      );
      heading.focus();
    },
    remove() {
      gone = true;
      host.remove();
    },
  };
}
