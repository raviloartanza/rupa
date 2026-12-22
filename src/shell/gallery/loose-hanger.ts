// The hanger with nothing on it (DESIGN.md, Empty gallery and Not found), by the rail's
// own physics: it is dragged or flicked along the rail, its hook leading, it swings and
// turns about the hook, and comes to rest. A pointer passing over it gives it a nudge.
import { Draggable, gsap, LEAN, TWIST } from "../../motion";
import { resting, step, SWING, TURN, type Spring } from "../../motion/spring";
import { halt, run } from "../../motion/swing";
import { clamp, nudge } from "../../rail/track";

/** The blow a press gives it, in degrees a second, as "Pick for me" gives a panel. */
const PRESS = 44;

export function looseHanger(slide: HTMLElement, hanger: HTMLElement, rail: HTMLElement) {
  const gone = new AbortController();
  const swing: Spring = { value: 0, velocity: 0 };
  const turn: Spring = { value: 0, velocity: 0 };
  let last = 0;
  let speed = 0;

  const frame = (seconds: number) => {
    const x = Number(gsap.getProperty(slide, "x"));
    const raw = seconds > 0 ? (x - last) / seconds : 0;
    last = x;
    speed += (raw - speed) * Math.min(1, seconds * 18);
    if (Math.abs(speed) < 4 && Math.abs(raw) < 4) speed = 0;
    // It trails the hook: moving right, its foot is left behind, as a panel's is.
    const lean = clamp(speed * LEAN, -SWING.most, SWING.most);
    const twist = clamp(-speed * TWIST, -TURN.most, TURN.most);
    step(swing, lean, seconds, SWING);
    step(turn, twist, seconds, TURN);
    if (!speed && !drag.isPressed && !drag.isThrowing && resting(swing, 0) && resting(turn, 0)) {
      for (const spring of [swing, turn]) Object.assign(spring, { value: 0, velocity: 0 });
      hanger.style.transform = "";
      return false;
    }
    hanger.style.transform = `perspective(1400px) rotateY(${turn.value.toFixed(2)}deg) rotate(${swing.value.toFixed(2)}deg)`;
    return true;
  };
  const wake = () => run(frame);
  const push = (velocity: number) => {
    swing.velocity += velocity;
    wake();
  };

  const [drag] = Draggable.create(slide, {
    type: "x",
    bounds: rail,
    inertia: true,
    edgeResistance: 0.8,
    minimumMovement: 4,
    maxDuration: 2.4,
    cursor: "grab",
    activeCursor: "grabbing",
    onPress() {
      this.applyBounds(rail);
      wake();
    },
    onDrag: wake,
    onThrowUpdate: wake,
    // A press that goes nowhere: it is set swinging, away from the side it was pressed on.
    onClick() {
      const box = hanger.getBoundingClientRect();
      push(this.pointerX < box.left + box.width / 2 ? -PRESS : PRESS);
    },
  });

  // As a pointer passes over it, by how fast it goes.
  let before = { x: 0, at: 0 };
  let over = false;
  slide.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse" || drag.isPressed) return;
      const pace = ((event.clientX - before.x) / Math.max(event.timeStamp - before.at, 8)) * 1000;
      before = { x: event.clientX, at: event.timeStamp };
      if (!over) push(nudge(before.at ? pace : 0));
      over = true;
    },
    { signal: gone.signal },
  );
  slide.addEventListener("pointerleave", () => (over = false), { signal: gone.signal });

  // A window made narrower leaves it on the rail.
  const sized = new ResizeObserver(() => drag.applyBounds(rail));
  sized.observe(rail);

  return {
    push,
    destroy() {
      gone.abort();
      sized.disconnect();
      halt(frame);
      drag.kill();
      gsap.set(slide, { clearProps: "transform" });
      hanger.style.transform = "";
    },
  };
}
