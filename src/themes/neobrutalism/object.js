// A fat star sawn from a block: flat paint, a thick outline along every edge, its own hard
// shadow behind it, and a face. It looks where the pointer is. A press squashes it, shuts its
// eyes, and turns it on by one point. mount(container, tokens) draws it, and returns update,
// start, stop, and dispose.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;
const POINTS = 9;
const DEPTH = 0.62;

/** The parts of the star. Each names what it is painted with. */
export function shape(THREE) {
  const corners = Array.from({ length: POINTS * 2 }, (_, i) => {
    const [angle, radius] = [(i * Math.PI) / POINTS + Math.PI / 2, i % 2 ? 1.36 : 1.92];
    return new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
  });
  const flat = new THREE.Shape(corners);
  const body = new THREE.ExtrudeGeometry(flat, { depth: DEPTH, bevelEnabled: false }).translate(0, 0, -DEPTH / 2);
  const parts = [{ name: "body", geometry: body, material: ["face", "side"] }];
  // The outline: a rod along every edge, and a ball where rods meet.
  const rod = (from, to) => {
    const along = to.clone().sub(from);
    const geometry = new THREE.CylinderGeometry(0.055, 0.055, along.length(), 8);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()));
    parts.push({ geometry: geometry.translate(...from.clone().lerp(to, 0.5)), material: "line" });
  };
  const at = (corner, z) => new THREE.Vector3(corner.x, corner.y, z);
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length];
    for (const z of [-DEPTH / 2, DEPTH / 2]) {
      rod(at(corner, z), at(next, z));
      parts.push({ geometry: new THREE.SphereGeometry(0.055, 8, 6).translate(corner.x, corner.y, z), material: "line" });
    }
    rod(at(corner, -DEPTH / 2), at(corner, DEPTH / 2));
  });
  // The face stays upright while the star turns behind it.
  for (const side of [-1, 1]) {
    const eye = new THREE.CircleGeometry(0.13, 24);
    parts.push({ name: "eye", geometry: eye, material: "ink", at: [side * 0.42, 0.2, DEPTH / 2 + 0.07] });
  }
  parts.push({ name: "smile", geometry: new THREE.TorusGeometry(0.34, 0.06, 8, 32, Math.PI), material: "ink", at: [0, -0.2, DEPTH / 2 + 0.07], turn: Math.PI });
  parts.push({ name: "gasp", geometry: new THREE.TorusGeometry(0.19, 0.06, 8, 32), material: "ink", at: [0, -0.4, DEPTH / 2 + 0.07] });
  // The hard shadow: the same outline, flat, down and to the right.
  parts.push({ name: "shadow", geometry: new THREE.ShapeGeometry(flat), material: "shade", at: [0.26, -0.26, -DEPTH] });
  return parts;
}

export function finish(THREE, tokens) {
  const flat = () => new THREE.MeshBasicMaterial();
  const made = { face: flat(), side: flat(), line: flat(), ink: flat(), shade: flat() };
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const paint = (next) => {
    const names = { face: "neobrutalism-block-a", side: "color-accent", line: "color-edge", ink: "neobrutalism-on-block", shade: "color-shadow" };
    for (const [part, name] of Object.entries(names)) {
      pen.fillStyle = next[name];
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      made[part].color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    }
  };
  paint(tokens);
  return { ...made, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 320;
  let renderer, scene, camera, look, star, eyes, smile, gasp;
  let [current, running, visible, frame, last, turns, wince] = [tokens, true, true, 0, 0, 0, 0];
  // Each spring: where it is, how fast it goes, and where it is heading.
  const squash = { value: 0, speed: 0, aim: 0 };
  const spin = { value: 0, speed: 0, aim: 0 };
  const gaze = { x: 0, y: 0, aimX: 0, aimY: 0 };

  const resting = (spring) => Math.abs(spring.aim - spring.value) < 0.001 && Math.abs(spring.speed) < 0.01;
  const moving = () => !calm.matches && running && visible && (wince > 0 || !resting(squash) || !resting(spin) || Math.hypot(gaze.aimX - gaze.x, gaze.aimY - gaze.y) > 0.002);

  function draw() {
    if (!star) return;
    star.rotation.z = spin.value;
    camera.position.set(Math.sin(gaze.x) * 9, Math.sin(gaze.y) * 9, Math.cos(gaze.x) * Math.cos(gaze.y) * 9);
    camera.lookAt(0, 0, 0);
    scene.scale.set(1 + squash.value, 1 - squash.value, 1);
    for (const eye of eyes) eye.scale.set(wince > 0 ? 1.3 : 1, wince > 0 ? 0.18 : 1, 1);
    smile.visible = wince <= 0;
    gasp.visible = wince > 0;
    renderer.render(scene, camera);
  }

  function advance(spring, step) {
    spring.speed += ((spring.aim - spring.value) * 260 - spring.speed * 13) * step;
    spring.value += spring.speed * step;
  }

  function tick(now) {
    const step = Math.min(now - last, 32) / 1000;
    last = now;
    advance(squash, step);
    advance(spin, step);
    const near = 1 - Math.exp((-4000 * step) / milliseconds(current["duration-move"]));
    gaze.x += (gaze.aimX - gaze.x) * near;
    gaze.y += (gaze.aimY - gaze.y) * near;
    wince = Math.max(0, wince - step * 1000);
    draw();
    frame = moving() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!star) return;
    if (calm.matches) [spin.value, squash.value, wince] = [spin.aim, 0, 0];
    if (frame || !moving()) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));
  function prod() {
    turns += 1;
    spin.aim = (turns * Math.PI * 2) / POINTS;
    squash.speed = 4; // a blow, not a place to go to
    wince = milliseconds(current["duration-move"]);
    wake();
  }
  function resize() {
    if (!star) return;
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
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    look = finish(THREE, current);
    await painted();

    const whole = new THREE.Group(); // the star without its face
    const built = shape(THREE).map((part) => {
      const material = Array.isArray(part.material) ? part.material.map((name) => look[name]) : look[part.material];
      const mesh = new THREE.Mesh(part.geometry, material);
      mesh.position.set(...(part.at ?? [0, 0, 0]));
      mesh.rotation.z = part.turn ?? 0;
      (["eye", "smile", "gasp"].includes(part.name) ? scene : whole).add(mesh);
      return { ...part, mesh };
    });
    scene.add(whole);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    eyes = built.filter((part) => part.name === "eye").map((part) => part.mesh);
    [smile, gasp] = ["smile", "gasp"].map((name) => built.find((part) => part.name === name).mesh);
    star = whole;
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", prod);
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches || !visible) return;
    gaze.aimX = (event.clientX / window.innerWidth - 0.5) * 0.7;
    gaze.aimY = (0.5 - event.clientY / window.innerHeight) * 0.4;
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
      scene?.traverse((one) => {
        one.geometry?.dispose();
        [one.material].flat().forEach((held) => held?.dispose());
      });
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
