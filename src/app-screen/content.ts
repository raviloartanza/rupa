// Tidewater, an invented coffee roaster: the same content in every theme, so themes
// can be compared (FR-07).

// The keys say where an order stands, in words any product can keep: they are the hooks a
// theme colours. The labels are Tidewater's own.
export const STATUSES = { new: "New", active: "Roasting", ready: "Packed", done: "Shipped" } as const;

export type Status = keyof typeof STATUSES;

export type Order = {
  number: number;
  customer: string;
  roast: string;
  bags: number;
  total: number;
  status: Status;
  /** The day of December it was placed. */
  day: number;
};

export const ROASTS = ["Harbour Blend", "Fog Lifter", "Night Shift Espresso", "Low Tide Decaf", "Huila Single Origin"];

const BAG_PRICE = 14;

export const priceOf = (bags: number) => bags * BAG_PRICE;

const order = (number: number, customer: string, roast: number, bags: number, status: Status, day: number): Order => ({
  number, customer, roast: ROASTS[roast], bags, total: priceOf(bags), status, day,
});

export const ORDERS: Order[] = [
  order(1052, "Harbor Books", 0, 12, "new", 22),
  order(1051, "Saltmarsh Café", 2, 40, "new", 22),
  order(1050, "Ines Duarte", 1, 2, "active", 21),
  order(1049, "North Pier Bakery", 0, 24, "active", 21),
  order(1048, "Oyster Yard", 2, 18, "ready", 20),
  order(1047, "Theo Lindqvist", 3, 3, "ready", 20),
  order(1046, "Lantern Hotel", 4, 30, "done", 19),
  order(1045, "Gull & Anchor", 1, 16, "done", 18),
  order(1044, "Priya Raman", 4, 4, "done", 18),
  order(1043, "Ferry Street Deli", 0, 20, "done", 17),
];

/** Bags a week, by channel, for the last eight weeks. */
export const WEEKS = [
  { week: 44, shop: 62, wholesale: 88 },
  { week: 45, shop: 70, wholesale: 96 },
  { week: 46, shop: 66, wholesale: 104 },
  { week: 47, shop: 84, wholesale: 92 },
  { week: 48, shop: 78, wholesale: 118 },
  { week: 49, shop: 96, wholesale: 122 },
  { week: 50, shop: 104, wholesale: 114 },
  { week: 51, shop: 118, wholesale: 138 },
];

export const CHART_TOP = 150;

/** The four figures; `share` is how full a theme may draw one, from 0 to 1. */
export const FIGURES = [
  { label: "Orders this week", value: 128, note: "12 more than last week", share: 0.72 },
  { label: "Bags to roast", value: 342, note: "Roast day is Wednesday", share: 0.57 },
  { label: "Revenue this week", value: "$9,860", note: "Up 8% on last week", share: 0.66 },
  { label: "Delivered on time", value: "96%", note: "2 parcels ran late", share: 0.96 },
];
