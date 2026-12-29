// On a staging address only (a host name that starts with `staging-`): a small corner with the
// frames a second the judge of frame rate counts and the quality step taken, so that the owner
// can see on a real device what the gallery's canvas and a theme's scene do. Production and
// local builds never show it, and nothing of it reaches a prompt.

export const onStaging = (host: string) => host.startsWith("staging-");

/** Whether this address asks for the measuring page of a frame (src/measure/): on a staging address only. */
export const measuring = (host: string, search: string) => onStaging(host) && new URLSearchParams(search).has("measure");

/** Whether this address asks for the trace: `?trace` on a staging address only. */
export const tracing = (host: string, search: string) => onStaging(host) && new URLSearchParams(search).has("trace");

// The top left corner is under no dock, navbar, or footer. It is read on any ground.
const CORNER = "position:fixed;left:4px;top:2px;z-index:2147483647;padding:0 4px;border-radius:3px;background:#000b;color:#fff;font:11px/14px ui-monospace,monospace;pointer-events:none";

export function meter(host: string, page: Document = document) {
  if (!onStaging(host)) return undefined;
  const corner = page.createElement("div");
  corner.setAttribute("aria-hidden", "true");
  corner.style.cssText = CORNER;
  corner.textContent = "-- fps, step 0";
  page.body.append(corner);
  return {
    show(rate: number, step: number) {
      corner.textContent = `${Math.round(rate)} fps, step ${step}`;
    },
    /** While what it measures is not the thing on screen. */
    hide(hidden: boolean) {
      if (hidden) corner.remove();
      else page.body.append(corner);
    },
    remove() {
      corner.remove();
    },
  };
}

/** A line of what happened, written over the page it happened in, for the owner to photograph on a
    device nobody else holds. `asked`: the trace was asked for on the page it began on. */
export function trace(line: string, asked = false) {
  if (!asked && !tracing(window.location.hostname, window.location.search)) return;
  let box = document.getElementById("rupa-trace");
  if (!box) {
    box = document.createElement("div");
    box.id = "rupa-trace";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = `${CORNER};top:18px;white-space:pre`;
    document.body.append(box);
  }
  box.textContent = [...box.textContent!.split("\n").filter(Boolean), line].slice(-10).join("\n");
}

/** What a stretch of frames took, from the moments they were drawn. */
export function framesTaken(times: readonly number[]) {
  const gaps = times.slice(1).map((at, i) => at - times[i]);
  return `${Math.round(times.at(-1)! - times[0])} ms in ${gaps.length} frames, the longest ${Math.round(Math.max(0, ...gaps))} ms`;
}

/** For `?trace`: the frames of what lasts until `done`, written when it ends. */
export function traceFrames(what: string, done: Promise<unknown>) {
  const times = [performance.now()];
  let over = false;
  const next = (now: number) => {
    if (over) return;
    times.push(now);
    requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
  void done.then(() => {
    over = true;
    trace(`${what}: ${framesTaken(times)}`, true);
  });
}
