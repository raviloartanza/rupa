// A flower bud on a curved stem: a whiplash of a stalk, two curling leaves, a tendril, and ten
// petals shaded from the heart to the tip, each drawn round with a fine line. A press opens the
// bud, and the next closes it; the plant leans after the pointer. mount(container, tokens) draws
// it, and returns update, start, stop, and dispose.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;
const TOP = 0.3; // where the stalk ends and the petals begin

/** The parts of the plant. Each names what it is made of. */
export function shape(THREE) {
  const parts = [];
  const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const tube = (points, radius, material) => {
    const curve = new THREE.CatmullRomCurve3(points);
    parts.push({ geometry: new THREE.TubeGeometry(curve, 48, radius, 8), material });
    return curve;
  };
  tube([v(-0.55, -2.25), v(0.42, -1.55), v(0.2, -0.85), v(-0.3, -0.3), v(0, TOP)], 0.06, "stem"); // and the tendril winds in on itself:
  tube(Array.from({ length: 24 }, (_, i) => {
    const [turn, size] = [i * 0.42, 0.62 * (1 - i / 27)];
    return i ? v(0.78 - Math.cos(turn) * size, -0.62 + Math.sin(turn) * size * 0.8, 0.02) : v(0.16, -0.88);
  }), 0.022, "stem");

  // A leaf is a flat outline, then curled along its length.
  const blade = (length, width, at, lean) => {
    const outline = new THREE.Shape().moveTo(0, 0).bezierCurveTo(length * 0.2, width, length * 0.7, width * 0.7, length, 0).bezierCurveTo(length * 0.6, -width * 0.6, length * 0.2, -width * 0.7, 0, 0);
    const geometry = new THREE.ShapeGeometry(outline, 16);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) position.setZ(i, Math.pow(position.getX(i) / length, 2) * 0.45);
    geometry.computeVertexNormals();
    const rib = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0), v(length * 0.34, 0.02, 0.06), v(length * 0.66, 0.02, 0.2), v(length * 0.96, 0, 0.42)]), 16, 0.012, 6);
    for (const [shaped, material] of [[geometry, "leaf"], [rib, "line"]]) parts.push({ geometry: shaped, material, at, lean });
  };
  blade(1.55, 0.42, [0.36, -1.5, 0.02], 0.55);
  blade(1.3, 0.34, [0.1, -1.05, -0.04], 2.62);
  // A petal: a sheet of points, widest below its middle, cupped across and bellied along.
  const petal = (length, width, belly) => {
    const half = (u) => width * Math.pow(Math.sin(Math.PI * Math.min(0.985, u * 0.9 + 0.06)), 0.75) * (1 - u * 0.3);
    const point = (u, side) => v(side * half(u), u * length, Math.sin(Math.PI * u * 0.93) * belly - side * side * half(u) * 0.55);
    const geometry = new THREE.PlaneGeometry(1, 1, 10, 18);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const at = point(uv.getY(i), uv.getX(i) * 2 - 1);
      position.setXYZ(i, at.x, at.y, at.z);
    }
    geometry.computeVertexNormals();
    const steps = Array.from({ length: 13 }, (_, i) => i / 12);
    const round = [...steps.map((u) => point(u, -1)), ...steps.slice(0, -1).reverse().map((u) => point(u, 1))];
    return { geometry, edge: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(round), 72, 0.011, 5) };
  };
  // Five outer petals and five inner, each with its turn about the stalk and its lean, shut and open.
  for (let i = 0; i < 10; i++) {
    const outer = i < 5;
    const turn = (i * Math.PI * 2) / 5 + (outer ? 0 : Math.PI / 5);
    parts.push({ name: "petal", ...petal(outer ? 1.3 : 1.14, outer ? 0.46 : 0.34, outer ? 0.44 : 0.3), material: "petal", at: [0, TOP, 0], turn, tilt: outer ? [0.02, 1.12] : [-0.04, 0.55] });
  }
  // The heart, seen when the petals stand apart.
  for (let i = 0; i < 7; i++) {
    const turn = (i * Math.PI * 2) / 7;
    const end = v(Math.cos(turn) * 0.2, TOP + 0.62 + (i % 2) * 0.1, Math.sin(turn) * 0.2);
    tube([v(0, TOP), v(end.x * 0.4, TOP + 0.34, end.z * 0.4), end], 0.012, "stem");
    parts.push({ geometry: new THREE.SphereGeometry(0.05, 10, 8).translate(end.x, end.y, end.z), material: "heart" });
  }
  return parts;
}
export function finish(THREE, tokens) {
  // The petal's colour runs from the heart to the tip: four dots of paint, smoothed.
  const dots = new Uint8Array(16).fill(255);
  const shading = new THREE.DataTexture(dots, 1, 4);
  Object.assign(shading, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const made = {
    petal: new THREE.MeshLambertMaterial({ map: shading, side: THREE.DoubleSide }),
    stem: new THREE.MeshLambertMaterial(),
    leaf: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
    line: new THREE.MeshBasicMaterial(),
    heart: new THREE.MeshBasicMaterial(),
  };
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const bytes = (value) => {
    pen.fillStyle = value;
    pen.fillRect(0, 0, 1, 1);
    return pen.getImageData(0, 0, 1, 1).data.slice(0, 3);
  };
  const paint = (next) => {
    const set = (material, value) => material.color.setRGB(...[...bytes(value)].map((byte) => byte / 255), THREE.SRGBColorSpace);
    const [heart, petal, pale] = ["art-nouveau-heart", "art-nouveau-petal", "color-surface"].map((name) => bytes(next[name]));
    const tip = petal.map((byte, i) => (byte + pale[i] * 2) / 3);
    [heart, petal, petal, tip].forEach((colour, i) => dots.set(colour, i * 4));
    shading.needsUpdate = true;
    set(made.stem, next["art-nouveau-stem"]);
    set(made.leaf, next["art-nouveau-stem"]);
    set(made.line, next["color-ink"]);
    set(made.heart, next["art-nouveau-heart"]);
  };
  paint(tokens);
  return { ...made, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 1200;
  let renderer, scene, camera, look, plant, petals;
  let [current, running, visible, frame, last, bloom, aim] = [tokens, true, true, 0, 0, 0, 0];
  const lean = { x: 0, aim: 0 };

  const moving = () => !calm.matches && running && visible && (Math.abs(aim - bloom) > 0.002 || Math.abs(lean.aim - lean.x) > 0.002);
  /** `bloom` runs from 0, shut, to 1, open. */
  function draw() {
    if (!plant) return;
    const eased = bloom * bloom * (3 - 2 * bloom);
    for (const { pivot, tilt } of petals) pivot.rotation.x = tilt[0] + (tilt[1] - tilt[0]) * eased;
    plant.rotation.set(0, lean.x * 0.7, -lean.x * 0.12);
    camera.position.set(0, 1.1 + eased * 1.4, 8.6);
    camera.lookAt(0, -0.25, 0);
    renderer.render(scene, camera);
  }

  function tick(now) {
    const step = Math.min(now - last, 50);
    last = now;
    const slow = milliseconds(current["duration-scene"]);
    bloom += Math.sign(aim - bloom) * Math.min(Math.abs(aim - bloom), step / slow);
    lean.x += (lean.aim - lean.x) * (1 - Math.exp((-6 * step) / slow));
    draw();
    frame = moving() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!plant) return;
    if (calm.matches) bloom = aim;
    if (frame || !moving()) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));
  function resize() {
    if (!plant) return;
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
    camera = new THREE.PerspectiveCamera(31, 1, 0.1, 40);
    const [sun, sky] = [new THREE.DirectionalLight(0xffffff, 1.6), new THREE.HemisphereLight(0xffffff, 0x555555, 1.9)];
    sun.position.set(-2, 3, 4);
    scene.add(sun, sky);
    look = finish(THREE, current);
    await painted();
    const whole = new THREE.Group();
    petals = [];
    for (const part of shape(THREE)) {
      const mesh = new THREE.Mesh(part.geometry, look[part.material]);
      if (part.name === "petal") {
        const [about, pivot] = [new THREE.Group(), new THREE.Group()];
        pivot.add(mesh, new THREE.Mesh(part.edge, look.line));
        about.add(pivot);
        about.position.set(...part.at);
        about.rotation.y = part.turn;
        whole.add(about);
        petals.push({ pivot, tilt: part.tilt });
      } else {
        mesh.position.set(...(part.at ?? [0, 0, 0]));
        mesh.rotation.z = part.lean ?? 0;
        whole.add(mesh);
      }
    }
    scene.add(whole);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    plant = whole;
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", () => ((aim = 1 - aim), wake()));
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches || !visible) return;
    lean.aim = event.clientX / window.innerWidth - 0.5;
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
      look?.petal.map.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
