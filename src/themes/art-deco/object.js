// A stepped tower, the house itself, seen from the street: setbacks that mirror each other,
// gold lines up the front, windows that light floor by floor, and at the top a crown of blades
// that opens like a fan. A press shuts the crown or opens it again, and the lights run up.
// mount(container, tokens) draws it, and returns update, start, stop, and dispose.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;
const FLOORS = 18;

/** What the tower is built of. Each part names what it is made of, and where its middle stands. */
export function shape(THREE) {
  const parts = [];
  const block = (material, w, h, d, x, y, z, floor) => parts.push({ geometry: new THREE.BoxGeometry(w, h, d), material, at: [x, y, z], floor });
  // Two steps of the plinth, then four tiers, each set back from the one under it.
  block("stone", 2.6, 0.16, 1.9, 0, -2.0, 0);
  block("stone", 2.2, 0.16, 1.6, 0, -1.84, 0);
  let base = -1.76;
  let floor = 0;
  for (const [width, height, depth, floors] of [[1.44, 1.36, 1.1, 8], [1.08, 0.98, 0.86, 5], [0.76, 0.72, 0.62, 3], [0.46, 0.42, 0.42, 2]]) {
    const [middle, front] = [base + height / 2, depth / 2];
    block("stone", width, height, depth, 0, middle, 0);
    block("gold", width + 0.07, 0.035, depth + 0.07, 0, base + height, 0);
    for (const side of [-0.5, -1 / 6, 1 / 6, 0.5]) block("gold", 0.028, height + 0.09, 0.03, side * (width - 0.03), middle + 0.045, front + 0.012);
    for (let row = 0; row < floors; row++, floor++)
      for (const column of [-1 / 3, 0, 1 / 3]) block("window", width * 0.15, (height / floors) * 0.46, 0.012, column * width, base + ((row + 0.5) * height) / floors, front + 0.006, floor);
    base += height;
  }
  // A wing each side of the lowest tier, so that the whole steps down to the street.
  for (const x of [-0.89, 0.89]) {
    block("stone", 0.34, 0.82, 0.8, x, -1.35, 0);
    block("gold", 0.4, 0.035, 0.86, x, -0.94, 0);
    block("gold", 0.028, 0.9, 0.03, x, -1.31, 0.412);
  }
  block("chrome", 0.035, 0.62, 0.035, 0, base + 0.31, 0);
  // The crown: nine blades about one pivot. `turn` is how far each leans when the fan is open.
  for (let i = -4; i <= 4; i++) {
    const [long, half] = [i % 2 ? 0.58 : 0.74, 0.085];
    const outline = new THREE.Shape().moveTo(0, 0).lineTo(-half, long * 0.9).quadraticCurveTo(0, long * 1.08, half, long * 0.9);
    parts.push({ geometry: new THREE.ShapeGeometry(outline), material: i % 2 ? "chrome" : "gold", at: [0, base, -0.06 - Math.abs(i) * 0.004], turn: (i * Math.PI) / 10.5 });
  }
  return parts;
}

export function finish(THREE, tokens) {
  const flat = () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const made = { stone: new THREE.MeshLambertMaterial(), gold: flat(), chrome: flat(), window: flat(), lit: flat() };
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const read = (value, colour) => {
    Object.assign(pen, { fillStyle: value }).fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  const paint = (next) => {
    const names = { stone: "art-deco-tower", gold: "color-accent", chrome: "art-deco-chrome", window: "color-sunken", lit: "color-accent" };
    for (const [part, name] of Object.entries(names)) read(next[name], made[part].color);
    made.lit.color.offsetHSL(0, 0, 0.14); // a lamp is brighter than the metal about it
  };
  paint(tokens);
  return { ...made, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 600;
  let renderer, scene, camera, look, parts;
  let [current, running, visible, frame, last, fan, lit, open] = [tokens, true, true, 0, 0, 0, 0, true];
  const lean = { x: 0, aim: 0 };

  const moving = () => !calm.matches && running && visible && (fan !== Number(open) || lit < 1 || Math.abs(lean.aim - lean.x) > 0.002);

  /** `fan` runs from 0, shut, to 1, open; `lit` from 0 to 1, the street to the roof. */
  function draw() {
    if (!parts) return;
    camera.position.set(Math.sin(lean.x) * 8.6, -0.7, Math.cos(lean.x) * 8.6);
    camera.lookAt(0, 0.12, 0);
    for (const part of parts) {
      if (part.turn !== undefined) part.mesh.rotation.z = -part.turn * fan;
      else if (part.floor !== undefined) part.mesh.material = part.floor < lit * FLOORS && (part.order * 37) % 11 > 2 ? look.lit : look.window; // some rooms are dark
    }
    renderer.render(scene, camera);
  }

  function tick(now) {
    const step = Math.min(now - last, 50);
    last = now;
    const near = 1 - Math.exp((-4 * step) / milliseconds(current["duration-move"]));
    fan += (Number(open) - fan) * near;
    if (Math.abs(Number(open) - fan) < 0.002) fan = Number(open);
    lit = Math.min(1, lit + step / milliseconds(current["duration-scene"]));
    lean.x += (lean.aim - lean.x) * near;
    draw();
    frame = moving() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!parts) return;
    if (calm.matches) [fan, lit] = [Number(open), 1];
    if (frame || !moving()) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));
  function resize() {
    if (!parts) return;
    const [w, h] = [container.clientWidth, container.clientHeight];
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }

  const painted = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))); // so input is answered between the steps
  async function build() {
    await painted();
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!context || gone.signal.aborted) return; // without WebGL the still stays
    renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow() ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    // A moon from the left and a glow from the street.
    const [moon, street] = [new THREE.DirectionalLight(0xffffff, 2.2), new THREE.HemisphereLight(0xffffff, 0x333333, 1.3)];
    moon.position.set(-3, 2, 3);
    scene.add(moon, street);
    look = finish(THREE, current);
    await painted();

    const built = shape(THREE).map((part, i) => {
      const mesh = new THREE.Mesh(part.geometry, look[part.material]);
      mesh.position.set(...part.at);
      scene.add(mesh);
      return { ...part, mesh, order: i };
    });
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    parts = built;
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", () => ((open = !open), (lit = 0), wake()));
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches || !visible) return;
    lean.aim = (event.clientX / window.innerWidth - 0.5) * 0.6;
    wake();
  });
  const watchers = [new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting) ? wake() : rest())), new ResizeObserver(resize)];
  for (const watcher of watchers) watcher.observe(container);
  build();

  return {
    update: (next) => ((current = next), look?.paint(next), draw()),
    start: () => ((running = true), wake()),
    stop: () => ((running = false), rest()),
    dispose() {
      this.stop();
      gone.abort();
      for (const watcher of watchers) watcher.disconnect();
      scene?.traverse((one) => [one.geometry, one.material].forEach((held) => held?.dispose()));
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
