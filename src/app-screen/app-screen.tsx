"use client";

// The one application every theme dresses: an order desk, working, with no style of its
// own. A theme styles these class names and may place decoration in the slots; a change
// to the markup is a change for every theme at once.

import { useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { CHART_TOP, FIGURES, ORDERS, priceOf, ROASTS, STATUSES, WEEKS, type Order, type Status } from "./content";

/**
 * Places for decoration, each empty and hidden from assistive technology when unfilled.
 * `chart` asks for the two series as lines in place of bars, for a theme that draws them so.
 */
export type Slots = Partial<Record<"backdrop" | "brand" | "navFoot" | "header" | "panelBar" | "empty" | "dialog", ReactNode>> & { chart?: "lines" };

const NAV = [
  ["overview", "Overview"],
  ["orders", "Orders"],
  ["trends", "Trends"],
  ["returns", "Returns"],
  ["help", "Help"],
] as const;

type Section = (typeof NAV)[number][0];

const TABS = [
  ["all", "All orders"],
  ["open", "To ship"],
  ["returns", "Returns"],
] as const;

type Tab = (typeof TABS)[number][0];

const COLUMNS = [
  ["number", "Order"],
  ["customer", "Customer"],
  ["roast", "Roast"],
  ["bags", "Bags", "cell-figure"],
  ["total", "Total", "cell-figure"],
  ["status", "Status"],
  ["day", "Placed"],
] as const;

type Sort = { key: keyof Order; rising: boolean };

const rank = (status: Status) => Object.keys(STATUSES).indexOf(status);

function compare(a: Order, b: Order, key: keyof Order) {
  if (key === "status") return rank(a.status) - rank(b.status);
  const [x, y] = [a[key], b[key]];
  return typeof x === "number" ? x - (y as number) : x.localeCompare(y as string);
}

/** A custom property a theme may draw with. */
const share = (name: string, value: number) => ({ [name]: Number(value.toFixed(3)) }) as CSSProperties;

const money = (value: number) => `$${value.toLocaleString("en-US")}`;

const linePath = (values: number[]) =>
  values.map((value, i) => `${i ? "L" : "M"}${((i + 0.5) / values.length) * 100} ${100 - (value / CHART_TOP) * 100}`).join(" ");

export function AppScreen({ slots = {} }: { slots?: Slots }) {
  const [orders, setOrders] = useState(ORDERS);
  const [current, setCurrent] = useState<Section>("overview");
  const [tab, setTab] = useState<Tab>("all");
  const [sort, setSort] = useState<Sort>({ key: "number", rising: false });
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [query, setQuery] = useState("");
  const [missing, setMissing] = useState(false);
  const [toast, setToast] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const wanted = query.trim().toLowerCase();
  const rows = orders
    .filter((order) => tab !== "open" || order.status !== "done")
    .filter((order) => `tw-${order.number} ${order.customer} ${order.roast} ${STATUSES[order.status]}`.toLowerCase().includes(wanted))
    .sort((a, b) => (sort.rising ? 1 : -1) * compare(a, b, sort.key));
  const chosen = rows.filter((order) => selected.has(order.number)).length;
  const lines = slots.chart === "lines";

  const go = (section: Section) => (event: MouseEvent) => {
    event.preventDefault();
    setCurrent(section);
    if (section === "orders") setTab("all");
    if (section === "returns") setTab("returns");
    const target = section === "returns" ? "orders" : section;
    event.currentTarget.closest(".app")?.querySelector(`[data-section="${target}"]`)?.scrollIntoView({ block: "start" });
  };

  const choose = (numbers: number[], on: boolean) => {
    const next = new Set(selected);
    for (const number of numbers) {
      if (on) next.add(number);
      else next.delete(number);
    }
    setSelected(next);
  };

  const moveTab = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const at = TABS.findIndex(([id]) => id === tab);
    const [next] = TABS[(at + step + TABS.length) % TABS.length];
    setTab(next);
    event.currentTarget.querySelector<HTMLElement>(`#tab-${next}`)?.focus();
  };

  const announce = (message: string) => {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(""), 8000);
  };

  const open = () => {
    dialog.current?.querySelector("form")?.reset();
    setMissing(false);
    dialog.current?.showModal();
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = String(form.get("customer")).trim();
    if (!customer) {
      setMissing(true);
      event.currentTarget.querySelector<HTMLElement>("#customer")?.focus();
      return;
    }
    const bags = Math.max(1, Math.round(Number(form.get("bags")) || 1));
    const number = Math.max(...orders.map((order) => order.number)) + 1;
    setOrders([{ number, customer, roast: String(form.get("roast")), bags, total: priceOf(bags), status: "new", day: 22 }, ...orders]);
    setTab("all");
    setQuery("");
    setSort({ key: "number", rising: false });
    dialog.current?.close();
    announce(`Order TW-${number} saved for ${customer}.`);
  };

  const panelBar = (id: string, title: string, extra?: ReactNode) => (
    <div className="panel-bar">
      <h2 className="panel-title" id={id}>
        {title}
      </h2>
      {extra}
      <span className="slot slot-bar" aria-hidden="true">
        {slots.panelBar}
      </span>
    </div>
  );

  return (
    <div className="app">
      <div className="app-backdrop" aria-hidden="true">
        {slots.backdrop}
      </div>
      <nav className="app-nav" aria-label="Main">
        <p className="app-brand">
          <span className="app-mark" aria-hidden="true">
            {slots.brand}
          </span>
          <span className="app-name">Tidewater</span>
        </p>
        <ul className="app-menu">
          {NAV.map(([id, label]) => (
            <li key={id}>
              <a className="app-link" href={`#${id}`} aria-current={current === id ? "page" : undefined} onClick={go(id)}>
                <span className="app-link-mark" aria-hidden="true" />
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="slot slot-nav" aria-hidden="true">
          {slots.navFoot}
        </div>
        <p className="app-user">
          <span className="avatar" aria-hidden="true">
            JA
          </span>
          <span>June Abara</span>
        </p>
      </nav>

      <div className="app-body">
        <header className="app-header">
          <div className="app-heading">
            <h1 className="app-title">Order desk</h1>
            <p className="app-date">Tuesday 22 December</p>
          </div>
          <form className="search" role="search" onSubmit={(event) => event.preventDefault()}>
            <label className="visually-hidden" htmlFor="search">
              Search orders
            </label>
            <input className="input" id="search" type="search" placeholder="Search orders" value={query} onChange={(event) => setQuery(event.target.value)} />
          </form>
          <div className="slot slot-header" aria-hidden="true">
            {slots.header}
          </div>
          <button className="button button-primary" type="button" onClick={open}>
            New order
          </button>
        </header>

        <main className="app-main">
          <section className="panel panel-figures" data-section="overview" aria-labelledby="title-overview">
            {panelBar("title-overview", "This week")}
            <dl className="figures">
              {FIGURES.map((figure, at) => (
                <div className="card figure" key={figure.label} data-tone={at + 1} style={share("--share", figure.share)}>
                  <dt className="figure-label">{figure.label}</dt>
                  <dd className="figure-value">{figure.value}</dd>
                  <dd className="figure-note">{figure.note}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="panel panel-chart" data-section="trends" aria-labelledby="title-trends">
            {panelBar(
              "title-trends",
              "Bags a week",
              <ul className="legend">
                <li data-series="1">Shop</li>
                <li data-series="2">Wholesale</li>
              </ul>,
            )}
            <figure className="chart" aria-labelledby="title-trends">
              <ul className="chart-axis" aria-hidden="true">
                {[1, 2 / 3, 1 / 3, 0].map((at) => (
                  <li key={at}>{Math.round(CHART_TOP * at)}</li>
                ))}
              </ul>
              <div className="chart-plot">
                <ol className="chart-groups">
                  {WEEKS.map(({ week, shop, wholesale }) => (
                    <li className="chart-group" key={week}>
                      {!lines && <span className="chart-bar" data-series="1" style={share("--value", shop / CHART_TOP)} aria-hidden="true" />}
                      {!lines && <span className="chart-bar" data-series="2" style={share("--value", wholesale / CHART_TOP)} aria-hidden="true" />}
                      <span className="chart-label" aria-hidden="true">
                        {week}
                      </span>
                      <span className="visually-hidden">
                        Week {week}: {shop} shop, {wholesale} wholesale
                      </span>
                    </li>
                  ))}
                </ol>
                {lines && (
                  <svg className="chart-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path className="chart-line" data-series="1" d={linePath(WEEKS.map((week) => week.shop))} />
                    <path className="chart-line" data-series="2" d={linePath(WEEKS.map((week) => week.wholesale))} />
                  </svg>
                )}
              </div>
            </figure>
          </section>

          <section className="panel panel-table" data-section="orders" aria-labelledby="title-orders">
            {panelBar(
              "title-orders",
              "Orders",
              <div className="tabs" role="tablist" aria-label="Order lists" onKeyDown={moveTab}>
                {TABS.map(([id, label]) => (
                  <button
                    className="tab"
                    type="button"
                    role="tab"
                    key={id}
                    id={`tab-${id}`}
                    aria-selected={tab === id}
                    aria-controls={id === "returns" ? "list-returns" : "list-orders"}
                    tabIndex={tab === id ? 0 : -1}
                    onClick={() => setTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>,
            )}

            <div className="tabpanel" role="tabpanel" id="list-orders" aria-labelledby={`tab-${tab === "open" ? "open" : "all"}`} hidden={tab === "returns"}>
              <div className="selection" hidden={chosen === 0}>
                <p className="selection-count" aria-live="polite">
                  {chosen} selected
                </p>
                <button
                  className="button button-quiet"
                  type="button"
                  onClick={() => {
                    setOrders(orders.map((order) => (selected.has(order.number) ? { ...order, status: "done" } : order)));
                    setSelected(new Set());
                    announce(`${chosen} ${chosen === 1 ? "order" : "orders"} marked as shipped.`);
                  }}
                >
                  Mark as shipped
                </button>
                <button className="button button-quiet" type="button" onClick={() => setSelected(new Set())}>
                  Clear selection
                </button>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <caption className="visually-hidden">Orders, newest first until sorted</caption>
                  <thead>
                    <tr>
                      <th className="cell-select" scope="col">
                        <input
                          className="check-box"
                          type="checkbox"
                          aria-label="Select all orders"
                          checked={rows.length > 0 && chosen === rows.length}
                          ref={(box) => {
                            if (box) box.indeterminate = chosen > 0 && chosen < rows.length;
                          }}
                          onChange={(event) => choose(rows.map((order) => order.number), event.target.checked)}
                        />
                      </th>
                      {COLUMNS.map(([key, label, kind]) => (
                        <th key={key} className={kind} scope="col" aria-sort={sort.key === key ? (sort.rising ? "ascending" : "descending") : undefined}>
                          <button className="sort" type="button" onClick={() => setSort({ key, rising: sort.key === key ? !sort.rising : true })}>
                            {label}
                            <span className="sort-mark" aria-hidden="true" />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((order) => (
                      <tr className="row" key={order.number} data-selected={selected.has(order.number) || undefined}>
                        <td className="cell-select">
                          <input
                            className="check-box"
                            type="checkbox"
                            aria-label={`Select order TW-${order.number}`}
                            checked={selected.has(order.number)}
                            onChange={(event) => choose([order.number], event.target.checked)}
                          />
                        </td>
                        <td className="cell-number" data-label="Order">
                          TW-{order.number}
                        </td>
                        <td className="cell-name" data-label="Customer">
                          {order.customer}
                        </td>
                        <td data-label="Roast">{order.roast}</td>
                        <td className="cell-figure" data-label="Bags">
                          {order.bags}
                        </td>
                        <td className="cell-figure" data-label="Total">
                          {money(order.total)}
                        </td>
                        <td data-label="Status">
                          <span className="status" data-status={order.status}>
                            <span className="status-dot" aria-hidden="true" />
                            {STATUSES[order.status]}
                          </span>
                        </td>
                        <td data-label="Placed">{order.day} Dec</td>
                      </tr>
                    ))}
                    {rows.length === 0 && (
                      <tr className="row-none">
                        <td colSpan={COLUMNS.length + 1}>No order matches “{query}”.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="tabpanel" role="tabpanel" id="list-returns" aria-labelledby="tab-returns" hidden={tab !== "returns"}>
              <div className="empty">
                <div className="slot slot-empty" aria-hidden="true">
                  {slots.empty}
                </div>
                <h3 className="empty-title">No returns this week</h3>
                <p className="empty-text">Every bag that left the roastery stayed where it went.</p>
                <button className="button" type="button" onClick={() => setTab("all")}>
                  Back to all orders
                </button>
              </div>
            </div>
          </section>
        </main>

        <footer className="app-footer" data-section="help">
          <p>Tidewater Coffee Roasters. Orders placed before noon leave the same day.</p>
          <ul className="footer-links">
            <li>
              <a className="link" href="#overview" onClick={go("overview")}>
                Back to the top
              </a>
            </li>
            <li>
              <a className="link" href="#returns" onClick={go("returns")}>
                See returns
              </a>
            </li>
          </ul>
        </footer>
      </div>

      <dialog
        className="dialog"
        ref={dialog}
        aria-labelledby="title-new"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <form className="dialog-form" noValidate onSubmit={save}>
          <div className="dialog-head">
            <h2 className="dialog-title" id="title-new">
              New order
            </h2>
            <button className="button button-quiet dialog-close" type="button" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
          <div className="slot slot-dialog" aria-hidden="true">
            {slots.dialog}
          </div>
          <div className="field field-input">
            <label className="field-label" htmlFor="customer">
              Customer
            </label>
            <input
              className="input"
              id="customer"
              name="customer"
              autoComplete="off"
              aria-invalid={missing || undefined}
              aria-describedby={missing ? "customer-error" : undefined}
              onChange={() => setMissing(false)}
            />
            <p className="field-error" id="customer-error" hidden={!missing}>
              Add who the order is for.
            </p>
          </div>
          <div className="field field-select">
            <label className="field-label" htmlFor="roast">
              Roast
            </label>
            <select className="select" id="roast" name="roast">
              {ROASTS.map((roast) => (
                <option key={roast}>{roast}</option>
              ))}
            </select>
          </div>
          <div className="field-row">
            <div className="field field-input">
              <label className="field-label" htmlFor="bags">
                Bags
              </label>
              <input className="input" id="bags" name="bags" type="number" min={1} max={500} defaultValue={6} />
            </div>
            <div className="field field-input">
              <label className="field-label" htmlFor="delivery">
                Delivery date
              </label>
              <input className="input" id="delivery" name="delivery" type="date" defaultValue="2026-12-29" />
            </div>
          </div>
          <div className="field field-input">
            <label className="field-label" htmlFor="note">
              Note for the packer
            </label>
            <textarea className="input" id="note" name="note" rows={2} />
          </div>
          <label className="check">
            <input className="check-box" type="checkbox" name="gift" />
            <span>Gift wrap each bag</span>
          </label>
          <label className="switch">
            <input className="switch-input" type="checkbox" role="switch" name="repeat" />
            <span className="switch-track" aria-hidden="true" />
            <span>Repeat every week</span>
          </label>
          <div className="dialog-actions">
            <button className="button" type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="button button-primary" type="submit">
              Save order
            </button>
          </div>
        </form>
      </dialog>

      <div className="toasts" role="status">
        <div className="toast" hidden={!toast}>
          <p className="toast-text">{toast}</p>
          <button className="button button-quiet toast-close" type="button" onClick={() => setToast("")}>
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
