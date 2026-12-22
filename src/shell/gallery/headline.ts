// The let-out headline (DESIGN.md, Effects): letters near the pointer let themselves
// out and the others take themselves in, while each line keeps its length. A letter
// keeps the box it had at rest; its glyph changes inside it and moves by a transform.
import { DURATION, gsap, SplitText } from "../../motion";
import { resting, step, SWING, type Spring } from "../../motion/spring";
import { halt, run } from "../../motion/swing";
import { onRail } from "../../rail/state";
import { advance, fit, letOut, REACH, type Advance } from "./fit";

/** The same spring as the swing, without its limit in degrees. */
const STRETCH = { ...SWING, most: undefined };

type Letter = { element: HTMLElement; advance: Advance; rest: number; spring: Spring; target: number; x: number; phrase: number };
type Line = { letters: Letter[]; length: number; y: number };
/** Where letters are let out from; without a y, the same place on every line. */
type Focus = { x: number; y?: number };

/** Where each letter's left edge is painted, read before the text is split. */
function paintedAt(heading: HTMLElement) {
  const edges: number[] = [];
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    for (let i = 0; i < node.length; i++) {
      if (/\s/.test(node.data[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      edges.push(range.getBoundingClientRect().left);
    }
  }
  return edges;
}

/** The advance of each character at 50, at rest, at 100, and at 150, in ems. */
function measure(heading: HTMLElement, characters: string[], rest: number) {
  const size = parseFloat(getComputedStyle(heading).fontSize);
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
  heading.append(probe);
  const found = new Map<string, { advance: Advance; rest: number }>();
  for (const character of new Set(characters)) {
    probe.textContent = character;
    const [narrow, at, normal, wide] = [50, rest, 100, 150].map((width) => {
      probe.style.fontStretch = `${width}%`;
      return probe.getBoundingClientRect().width / size;
    });
    found.set(character, { advance: [narrow, normal, wide], rest: at });
  }
  probe.remove();
  return found;
}

export function letOutHeadline(heading: HTMLElement, { fine }: { fine: boolean }) {
  const gone = new AbortController();
  let split: SplitText | undefined;
  let lines: Line[] = [];
  let base = 100;
  let size = 16;
  let arrival: gsap.core.Animation | undefined;

  const write = () => {
    for (const line of lines) {
      let shift = 0;
      for (const letter of line.letters) {
        const width = Math.round(Math.min(150, Math.max(50, letter.spring.value)));
        letter.element.style.fontStretch = `${width}%`;
        letter.element.style.transform = `translateX(${shift.toFixed(2)}px)`;
        shift += advance(letter.advance, width) - advance(letter.advance, base);
      }
    }
  };
  const frame = (seconds: number) => {
    let busy = false;
    for (const line of lines) {
      for (const letter of line.letters) {
        if (resting(letter.spring, letter.target)) Object.assign(letter.spring, { value: letter.target, velocity: 0 });
        else {
          step(letter.spring, letter.target, seconds, STRETCH);
          busy = true;
        }
      }
    }
    write();
    return busy;
  };

  /** Lets out around a focus with a strength, or around chosen letters; nothing: rest. */
  function lean(wants?: (letter: Letter, line: Line) => number) {
    for (const line of lines) {
      const wanted = line.letters.map((letter) => base + (150 - base) * (wants?.(letter, line) ?? 0));
      const widths = wants ? fit(line.letters.map((letter) => letter.advance), wanted, line.length) : wanted;
      line.letters.forEach((letter, i) => (letter.target = widths[i]));
    }
    run(frame);
  }
  // DESIGN.md's reach of 220 px, drawn in on a short line, where it would take in the
  // whole of it and leave no letter to give way.
  const around = ({ x, y }: Focus, strength = 1) =>
    lean((letter, line) => strength * letOut(Math.hypot(letter.x - x, y === undefined ? 0 : line.y - y), Math.min(REACH, line.length * 0.3)));
  /** A sweep is too quick for the springs to follow, so it sets the letters itself. */
  const hold = () => {
    for (const { letters } of lines) for (const { spring, target } of letters) Object.assign(spring, { value: target, velocity: 0 });
  };

  function build() {
    const edges = paintedAt(heading);
    split = SplitText.create(heading, { type: "words,chars" });
    const style = getComputedStyle(heading);
    base = parseFloat(style.fontStretch) || 100;
    size = parseFloat(style.fontSize);
    const characters = split.chars as HTMLElement[];
    const measured = measure(heading, characters.map((element) => element.textContent!), base);
    for (const element of characters) element.style.width = `${measured.get(element.textContent!)!.rest}em`;
    // Splitting loses the kerning between letters; put each back where it was painted.
    const loose = characters.map((element) => element.getBoundingClientRect().left);
    characters.forEach((element, i) => {
      if (i && element.parentElement === characters[i - 1].parentElement) {
        element.style.marginLeft = `${(edges[i] - edges[i - 1] - (loose[i] - loose[i - 1])) / size}em`;
      }
    });
    const box = heading.getBoundingClientRect();
    const phrases = [...heading.querySelectorAll(".phrase")];
    const byTop = new Map<number, Line>();
    for (const element of characters) {
      const rect = element.getBoundingClientRect();
      const top = Math.round(rect.top);
      const line = byTop.get(top) ?? { letters: [], length: 0, y: rect.top + rect.height / 2 - box.top };
      const [narrow, normal, wide] = measured.get(element.textContent!)!.advance;
      const inPixels: Advance = [narrow * size, normal * size, wide * size];
      line.letters.push({
        element,
        advance: inPixels,
        rest: base,
        spring: { value: base, velocity: 0 },
        target: base,
        x: rect.left + rect.width / 2 - box.left,
        phrase: phrases.findIndex((phrase) => phrase.contains(element)),
      });
      line.length += advance(inPixels, base);
      byTop.set(top, line);
    }
    lines = [...byTop.values()];
  }

  function unbuild() {
    halt(frame);
    lines = [];
    split?.revert();
    split = undefined;
  }

  /**
   * On arrival the line fits itself once. On touch the three phrases then take turns:
   * the letting out runs along one while its lines keep their length. The letters
   * spring back each time a run ends.
   */
  function arrive() {
    const timeline = gsap.timeline({ delay: DURATION.small });
    const runs = (duration: number, position: string, to: (along: number) => void) => {
      const at = { along: 0 };
      timeline.to(at, {
        along: 1,
        duration,
        ease: "shears",
        onUpdate: () => {
          to(at.along);
          hold();
        },
        onComplete: () => lean(),
      }, position);
    };
    const end = Math.max(0, ...lines.flatMap((line) => line.letters.map((letter) => letter.x)));
    runs(DURATION.scene, ">", (along) => around({ x: end * along - REACH * (1 - along) }));
    if (!fine) {
      for (const phrase of [0, 1, 2]) {
        const its = lines.flatMap((line) => line.letters.filter((letter) => letter.phrase === phrase).map((letter) => ({ letter, line })));
        if (its.length) {
          runs(DURATION.sheet, `>+${DURATION.small}`, (along) => {
            const { letter, line } = its[Math.round(along * (its.length - 1))];
            around({ x: letter.x, y: line.y });
          });
        }
      }
    }
    arrival = timeline;
  }

  void document.fonts.ready.then(() => {
    if (gone.signal.aborted) return;
    build();
    arrive();

    if (fine) {
      let near = false;
      window.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType !== "mouse") return;
          const box = heading.getBoundingClientRect();
          const x = event.clientX - box.left;
          const y = event.clientY - box.top;
          const now = x > -220 && x < box.width + 220 && y > -120 && y < box.height + 120;
          if (now || near) arrival?.kill();
          if (now) around({ x, y });
          else if (near) lean();
          near = now;
        },
        { signal: gone.signal },
      );
      document.documentElement.addEventListener("pointerleave", () => lean(), { signal: gone.signal });
    } else {
      // The swipe on the rail tilts the line: it lets out on the side it is pushed to.
      let tilted = false;
      const unheard = onRail(({ speed }) => {
        const tilt = Math.max(-1, Math.min(1, speed / 1400));
        if (Math.abs(tilt) > 0.06) {
          arrival?.kill();
          tilted = true;
          around({ x: (heading.clientWidth / 2) * (1 + tilt) }, Math.min(1, Math.abs(tilt) * 1.6));
        } else if (tilted) {
          tilted = false;
          lean();
        }
      });
      gone.signal.addEventListener("abort", unheard);
    }

    let width = window.innerWidth;
    let waiting = 0;
    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth === width) return;
        width = window.innerWidth;
        arrival?.kill();
        unbuild();
        window.clearTimeout(waiting);
        waiting = window.setTimeout(build, 150);
      },
      { signal: gone.signal },
    );
    gone.signal.addEventListener("abort", () => window.clearTimeout(waiting));
  });

  return () => {
    gone.abort();
    arrival?.kill();
    unbuild();
  };
}
