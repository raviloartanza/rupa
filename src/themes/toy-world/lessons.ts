// Whirligig's lessons, as its studio holds them: in memory alone, as before after a reload.
// What the planet shows of them is one small record for each place and spot (`stands`), which
// the scene reads. Every word here is the application's own and reaches no prompt.

export const AGES = ["4–5", "6–7", "8–9"] as const;
export type Age = (typeof AGES)[number];

/** Who makes lessons here; the first is the one at the desk. */
export const MAKERS = { mara: "Mara Holt", ines: "Ines Duarte", tobi: "Tobi Adeyemi", noor: "Noor Rahimi" } as const;
export type Maker = keyof typeof MAKERS;

export const AT_HAND = ["Paper", "Crayons", "A torch", "Two cups", "Scissors", "A grown-up"] as const;

/** The four places the landing page knows, and the free ground around them, each by the name
    the list of places gives it. Where a spot is stands in world.js. */
export const HOMES = { harbour: "The harbour", observatory: "The observatory hill", garden: "The garden", workshop: "The mill" } as const;
export const SPOTS = {
  meadow: "The meadow",
  orchard: "The orchard",
  shore: "The west shore",
  ridge: "The ridge",
  hollow: "The hollow",
  point: "The point",
  ferry: "The ferry steps",
  down: "The long down",
  lookout: "The lookout",
  field: "The far field",
} as const;

export type Lesson = {
  id: string;
  name: string;
  /** The word on its sign, on the planet. */
  tag: string;
  /** What the child reads. */
  reads: string;
  age: Age;
  minutes: number;
  /** Opens only at night. */
  night: boolean;
  hand: string[];
  /** Read aloud once by its maker, as every lesson is before it goes out. */
  aloud: boolean;
  maker: Maker;
  /** Where it stands: a place or a spot; "" while it is in the box. */
  spot: string;
  /** The building it is on the planet; "" for the four places, which have their own. */
  kind: string;
  published: boolean;
  /** Children there now. */
  here: number;
  /** Finished this week. */
  week: number;
  /** Who finished it lately, and when. */
  lately: [who: string, when: string][];
  /** What the children still have, while a change of a published lesson is not out. */
  live?: Shown;
};

/** What of a lesson a child is shown. */
type Shown = Pick<Lesson, "name" | "reads" | "age" | "minutes" | "night" | "hand">;
const shown = ({ name, reads, age, minutes, night, hand }: Shown): Shown => ({ name, reads, age, minutes, night, hand });

const lesson = (one: Partial<Lesson> & Pick<Lesson, "id" | "tag" | "name" | "reads" | "age" | "minutes" | "maker">): Lesson => ({
  night: false,
  hand: [],
  aloud: true,
  spot: "",
  kind: "",
  published: false,
  here: 0,
  week: 0,
  lately: [],
  ...one,
});

export const LESSONS: Lesson[] = [
  lesson({ id: "bridge", tag: "Bridge", name: "The bridge that holds", reads: "Lay your sticks across the gap. Which bridge carries the most pebbles before it sags?", age: "8–9", minutes: 12, maker: "mara", hand: ["Paper", "Scissors"], spot: "meadow", kind: "bridge" }),
  lesson({ id: "owl", tag: "Owl", name: "Owl's night words", reads: "The owl only says words that begin like its own name. Which will it say?", age: "6–7", minutes: 6, maker: "tobi", night: true, hand: ["A torch"], aloud: false, spot: "lookout", kind: "owl" }),
  lesson({ id: "shadows", tag: "Shadows", name: "Shadows at noon", reads: "Mark where the flagpole's shadow ends, then guess where it will be after your snack.", age: "8–9", minutes: 10, maker: "ines", hand: ["Paper", "Crayons"], kind: "dial" }),
  lesson({ id: "seeds", tag: "Seeds", name: "Seeds that travel", reads: "Some seeds fly, some float, some ride on a sock. Sort them by the way they go.", age: "4–5", minutes: 6, maker: "noor", kind: "tent" }),
  lesson({ id: "harbour", tag: "Boat", name: "Even the boat", reads: "Load the crates so she sits level. Heavy on one side and she lists.", age: "6–7", minutes: 8, maker: "ines", hand: ["Two cups"], spot: "harbour", published: true, here: 3, week: 14, lately: [["Lia", "4 minutes ago"], ["Omar", "this morning"], ["Yuki", "yesterday"]] }),
  lesson({ id: "observatory", tag: "Stars", name: "Join the stars", reads: "Join the stars in their order, then give the shape a name of your own.", age: "6–7", minutes: 10, maker: "tobi", night: true, hand: ["Paper", "A torch"], spot: "observatory", published: true, here: 1, week: 9, lately: [["Theo", "last night"], ["Ana", "last night"]] }),
  lesson({ id: "garden", tag: "Flower", name: "Two paints, one flower", reads: "Mix two paints, plant the seed, and water it until it shows its colour.", age: "4–5", minutes: 6, maker: "noor", hand: ["Crayons"], spot: "garden", published: true, here: 4, week: 17, lately: [["Nia", "just before lunch"], ["Sam", "this morning"], ["Ade", "yesterday"]] }),
  lesson({ id: "workshop", tag: "Mill", name: "Make the last wheel turn", reads: "Set the wheels on the pegs so that the last one turns the mill.", age: "8–9", minutes: 12, maker: "mara", hand: ["Paper", "Scissors"], spot: "workshop", published: true, here: 2, week: 7, lately: [["Yuki", "this morning"], ["Omar", "Monday"]] }),
  lesson({ id: "sheep", tag: "Sheep", name: "Count the sheep home", reads: "The gate is open. Count each sheep as it comes, and find the one that hid.", age: "4–5", minutes: 5, maker: "noor", spot: "orchard", kind: "fold", published: true, here: 2, week: 11, lately: [["Ana", "this morning"], ["Theo", "yesterday"]] }),
  lesson({ id: "bakery", tag: "Loaves", name: "Halves at the bakery", reads: "Share the loaves so that every table gets the same, with nothing left on the board.", age: "8–9", minutes: 15, maker: "ines", hand: ["Paper", "Crayons"], spot: "shore", kind: "bakery", published: true, week: 8, lately: [["Omar", "yesterday"], ["Lia", "Monday"]] }),
  lesson({ id: "balloon", tag: "Balloon", name: "Clouds from the basket", reads: "Read the sky from the basket. Which cloud brings the rain to the village?", age: "6–7", minutes: 9, maker: "tobi", hand: ["Paper"], spot: "ridge", kind: "mast", published: true, here: 1, week: 6, lately: [["Sam", "this morning"]] }),
  lesson({ id: "post", tag: "Post", name: "Letters for the post", reads: "Every parcel wants its first letter. Put each one in the right sack.", age: "4–5", minutes: 7, maker: "mara", hand: ["Crayons"], spot: "hollow", kind: "post", published: true, week: 10, lately: [["Nia", "yesterday"], ["Ade", "Monday"]] }),
  lesson({ id: "pond", tag: "Pond", name: "Who lives in the pond?", reads: "Wait very quietly, then match each ripple to the one who made it.", age: "6–7", minutes: 8, maker: "noor", spot: "point", kind: "hide", published: true, here: 2, week: 4, lately: [["Theo", "just before lunch"]] }),
];

export type State = "published" | "draft" | "box";

export const stateOf = ({ spot, published }: Lesson): State => (!spot ? "box" : published ? "published" : "draft");

/** What a lesson still lacks before it can go out, in the order the check names them. */
export function missing({ name, reads, aloud, spot }: Lesson): ("words" | "aloud" | "place")[] {
  return [
    ...(name.trim() && reads.trim().length >= 20 ? [] : (["words"] as const)),
    ...(aloud ? [] : (["aloud"] as const)),
    ...(spot ? [] : (["place"] as const)),
  ];
}

/** The list with one lesson changed; the same list where nothing is. */
export function change(lessons: Lesson[], id: string, made: (lesson: Lesson) => Partial<Lesson>): Lesson[] {
  if (!lessons.some((one) => one.id === id)) return lessons;
  return lessons.map((one) => {
    if (one.id !== id) return one;
    const next = { ...one, ...made(one) };
    if (!one.published || !next.published) return { ...next, live: undefined };
    // A published lesson keeps what the children have until the change is published.
    const live = one.live ?? shown(one);
    return { ...next, live: JSON.stringify(shown(next)) === JSON.stringify(live) ? undefined : live };
  });
}

/** Back to what the children have. */
export const revert = (lessons: Lesson[], id: string) => change(lessons, id, (one) => one.live ?? {});

export function publish(lessons: Lesson[], id: string) {
  const one = lessons.find((each) => each.id === id);
  if (!one || missing(one).length || (one.published && !one.live)) return lessons;
  return lessons.map((each) => (each === one ? { ...each, published: true, live: undefined } : each));
}

/** Where a lesson may be put: its own place first, where it has one, and any free spot. */
export function freeSpots(lessons: Lesson[], id: string): string[] {
  const taken = new Set(lessons.map((one) => one.spot));
  return [...(id in HOMES ? [id] : []), ...Object.keys(SPOTS)].filter((spot) => !taken.has(spot));
}

export function put(lessons: Lesson[], id: string, spot: string) {
  return freeSpots(lessons, id).includes(spot) ? change(lessons, id, () => ({ spot, published: false })) : lessons;
}

export const takeOff = (lessons: Lesson[], id: string) => change(lessons, id, () => ({ spot: "", published: false, here: 0 }));

/** A new lesson in the box. */
export function add(lessons: Lesson[]): Lesson[] {
  let n = 1;
  while (lessons.some((one) => one.id === `new-${n}`)) n++;
  return [...lessons, lesson({ id: `new-${n}`, tag: "New", name: "A new lesson", reads: "", age: "6–7", minutes: 8, maker: "mara", kind: "cabin", aloud: false })];
}

/** What the scene is told stands at a place or a spot. */
export type Stand = { kind?: string; away?: boolean; site: boolean; figures: number; flags: number };

/** One flag for every five finished this week, and no more than four: enough to compare places by. */
export const flagsFor = (week: number) => Math.min(4, Math.ceil(week / 5));

/** Whether the visitor finished it just now, on the landing page. */
export const justNow = (one: Lesson) => one.lately[0]?.[1] === "just now";

export function stands(lessons: Lesson[]): Record<string, Stand> {
  const told: Record<string, Stand> = {};
  // A place without its lesson is taken from the planet.
  for (const home of Object.keys(HOMES)) if (!lessons.some((one) => one.spot === home)) told[home] = { away: true, site: false, figures: 0, flags: 0 };
  for (const one of lessons) {
    if (!one.spot) continue;
    told[one.spot] = {
      // At a place of its own it is the place; elsewhere it is a building of its kind.
      ...(one.spot in HOMES ? {} : { kind: one.kind || "cabin" }),
      site: !one.published,
      figures: one.published ? Math.min(5, one.here) : 0,
      // One goes up as it opens, and the visitor's own flies beside the rest.
      flags: one.published ? Math.max(1, flagsFor(one.week)) + +justNow(one) : 0,
    };
  }
  return told;
}

/** What the landing page's planet shows of the studio: the buildings published during the visit, at
    spots where none of them stood published before. Its four places are its own. */
export function opened(lessons: Lesson[]): Record<string, Stand> {
  const fresh = lessons.filter(({ id, spot, published }) => published && spot && !(spot in HOMES) && !LESSONS.some((one) => one.id === id && one.published && one.spot === spot));
  return Object.fromEntries(fresh.map((one) => [one.spot, { kind: one.kind || "cabin", site: false, figures: 0, flags: 1 }]));
}

export const weekTotal = (lessons: Lesson[]) => lessons.reduce((sum, one) => sum + one.week, 0);

/** Flags the visitor planted on the landing page: each such lesson was finished just now. */
export function finished(lessons: Lesson[], places: readonly string[]) {
  return places.reduce((all, id) => {
    const one = all.find((each) => each.id === id);
    if (!one || justNow(one)) return all;
    return change(all, id, () => ({ week: one.week + 1, lately: [["You", "just now"], ...one.lately] }));
  }, lessons);
}

export function matches(one: Lesson, query: string, state: string, age: string) {
  const words = `${one.name} ${one.reads} ${MAKERS[one.maker]}`.toLowerCase();
  return words.includes(query.trim().toLowerCase()) && (state === "all" || stateOf(one) === state) && (age === "all" || one.age === age);
}

/** Every spot, west to east round the planet. */
const AROUND = ["down", "shore", "harbour", "workshop", "field", "orchard", "ridge", "meadow", "ferry", "observatory", "garden", "hollow", "lookout", "point"];

/** The lesson standing next to one, to the east (1) or the west (-1). */
export function neighbour(lessons: Lesson[], id: string, step: 1 | -1): string {
  const placed = lessons.filter((one) => one.spot).sort((one, two) => AROUND.indexOf(one.spot) - AROUND.indexOf(two.spot));
  const at = placed.findIndex((one) => one.id === id);
  return at < 0 ? (placed[0]?.id ?? id) : placed[(at + step + placed.length) % placed.length].id;
}
