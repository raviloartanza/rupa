// What a visitor did on one of Whirligig's pages that the other shows. Held for the visit and gone
// with a reload: each theme with a dashboard keeps its own record this way (a lamp ordered, a seat
// booked, a driver followed), and none of it reaches a prompt.
import { visit } from "../../frame/visit";
import type { Stand } from "./lessons";

/** The places where a flag was planted on the landing page. */
export const planted = visit<readonly string[]>([]);
/** What the studio has published since, as the landing page's planet is told it. */
export const published = visit<Record<string, Stand>>({});
