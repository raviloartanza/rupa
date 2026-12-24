// What a measuring page shows: how far it is, then the figures and the button that copies
// them. It stands in a shadow tree, so that no page's styles reach it, and in a modal dialog,
// so that no press reaches what is measured. Only the measuring pages load this.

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
tr.detail td { text-align: left; padding: 0 0 8px; color: #555; }
tr.head th, tr.head td { border-bottom: 0; }
th small { display: block; font-weight: 400; color: #555; }
.wide { overflow-x: auto; }
`;

export type Make = <K extends keyof HTMLElementTagNameMap>(name: K, text?: string, ...children: Node[]) => HTMLElementTagNameMap[K];

export const list = (make: Make, items: string[]) => make("ul", undefined, ...items.map((item) => make("li", item)));

/** A table's columns, each named for a screen reader too. */
export const columns = (make: Make, names: string[]) =>
  make(
    "thead",
    undefined,
    make(
      "tr",
      undefined,
      ...names.map((name) => {
        const cell = make("th", name);
        cell.scope = "col";
        return cell;
      }),
    ),
  );

/** @param title what the run is called while it runs; `asked` what it asks of whoever waits. */
export function createPanel(title: string, asked: string, page: Document = document) {
  const host = page.createElement("div");
  host.dataset.measure = "";
  const root = host.attachShadow({ mode: "open" });

  const make: Make = (name, text, ...children) => {
    const element = page.createElement(name);
    if (text !== undefined) element.textContent = text;
    element.append(...children);
    return element;
  };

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

  const show = (state: string, name: string, ...children: Node[]) => {
    dialog.dataset.state = state;
    heading.textContent = name;
    // Not a `main`: the page behind has its own.
    const column = make("div", undefined, heading, ...children);
    column.className = "page";
    dialog.replaceChildren(column);
    open();
  };

  const again = () => {
    const button = make("button", "Start again");
    button.type = "button";
    // A new page is the only clean start: nothing built, judged, or drawn yet.
    button.addEventListener("click", () => location.reload());
    return button;
  };

  const bar = make("progress");
  const status = make("p");
  status.setAttribute("aria-live", "polite");

  return {
    make,
    /** How far the run is, from 0 to 1, and what it is at. */
    progress(done: number, what: string) {
      if (dialog.dataset.state !== "measuring") {
        bar.setAttribute("aria-label", "How far the run is");
        show("measuring", title, make("p", asked), bar, status);
      }
      bar.max = 1;
      bar.value = done;
      status.textContent = what;
    },
    spoiled(why: string) {
      show("results", "The run was spoiled", make("p", `${why} The figures would be wrong, so there are none.`), again());
      heading.focus();
    },
    stopped(name: string, why: string) {
      show("results", name, make("p", why), again());
      heading.focus();
    },
    /** The button that copies `text`, then `content`. */
    results(text: string, ...content: Node[]) {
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
      show("results", "Results", copy, said, shown, ...content);
      heading.focus();
    },
    remove() {
      gone = true;
      host.remove();
    },
  };
}
