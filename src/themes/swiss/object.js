// Three plain shapes on nine fields: a sphere, a cube, and a cone, printed flat in two tones.
// A press on a field brings a shape there, across and then down; Enter moves all three one
// field on. Nothing turns and nothing loops: it draws only while a shape travels.
import * as THREE from "three";

const ACROSS = 3; // fields to a row and to a column, one unit each
const START = [2, 3, 7]; // sphere, cube, cone: no two in one row or column
const TILT = [[0, 0], [0.62, 0.78], [0.38, 0]]; // about x and y, so each shows its form

const narrow = () => window.matchMedia("(max-width: 767px)").matches;
const centre = (field) => [(field % ACROSS) - 1, 1 - Math.floor(field / ACROSS)];

export function shape(THREE) {
  const fine = narrow() ? 24 : 48;
  return [new THREE.SphereGeometry(0.42, fine, fine), new THREE.BoxGeometry(0.54, 0.54, 0.54), new THREE.ConeGeometry(0.4, 0.82, fine)];
}

export function finish(THREE, tokens) {
  // Lit or not lit, with a hard line between: ink on paper, not a rendering.
  const materials = [0, 1, 2].map(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { face: { value: new THREE.Color() }, side: { value: new THREE.Color() } },
        vertexShader: "varying vec3 facing; void main() { facing = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform vec3 face, side; varying vec3 facing; void main() { gl_FragColor = vec4(mix(side, face, step(0.3, dot(normalize(facing), normalize(vec3(-0.55, 0.7, 0.45))))), 1.0); }",
      }),
  );

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const bytes = (colour) => {
    // Any CSS colour, as the bytes of the screen.
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((part) => part / 255);
  };
  const paint = (next) => {
    const ground = bytes(next["color-ground"]);
    ["color-accent", "color-ink", "color-ink-soft"].forEach((name, at) => {
      const face = bytes(next[name]);
      materials[at].uniforms.face.value.setRGB(...face);
      // The unlit side is the same ink, printed thinner.
      materials[at].uniforms.side.value.setRGB(...face.map((part, i) => part * 0.62 + ground[i] * 0.38));
    });
  };
  paint(tokens);
  return { materials, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  let renderer, scene, camera, look, meshes;
  let [current, running, frame] = [tokens, true, 0];
  const fields = [...START];
  const turns = [0, 1, 2]; // the shape that has stood longest is the first to move
  const trips = []; // per shape: where it left from, and when

  const time = () => {
    const value = String(current["duration-move"]).trim();
    return calm.matches ? 0 : parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };

  // Puts every shape where it is by now, and draws. True while one is still on its way.
  function draw(now = performance.now()) {
    if (!meshes) return false;
    let moving = false;
    meshes.forEach((mesh, at) => {
      const to = centre(fields[at]);
      const trip = trips[at];
      const part = trip && time() ? Math.min(1, Math.max(0, (now - trip.began) / time())) : 1;
      moving ||= part < 1;
      // Across in the first half of the way, down or up in the second.
      const x = trip ? trip.from[0] + (to[0] - trip.from[0]) * Math.min(1, part * 2) : to[0];
      const y = trip ? trip.from[1] + (to[1] - trip.from[1]) * Math.max(0, part * 2 - 1) : to[1];
      mesh.position.set(x, y, 0);
    });
    renderer.render(scene, camera);
    return moving;
  }

  function tick(now) {
    frame = draw(now) ? requestAnimationFrame(tick) : 0;
  }
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  function send(at, field) {
    const where = meshes?.[at].position;
    trips[at] = { from: where ? [where.x, where.y] : centre(fields[at]), began: performance.now() };
    fields[at] = field;
    turns.push(...turns.splice(turns.indexOf(at), 1));
  }

  function press(field) {
    const here = fields.indexOf(field);
    if (here < 0) return send(turns[0], field);
    // Pressed where a shape stands, it gives up the field for the next free one.
    let next = field;
    do next = (next + 1) % (ACROSS * ACROSS);
    while (fields.includes(next));
    send(here, next);
  }

  function resize() {
    if (!meshes) return;
    renderer.setSize(container.clientWidth, container.clientHeight, false);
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
    camera = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 10);
    camera.position.z = 5;
    look = finish(THREE, current);
    await painted();
    const made = shape(THREE).map((geometry, at) => {
      const mesh = new THREE.Mesh(geometry, look.materials[at]);
      mesh.rotation.set(...TILT[at], 0);
      scene.add(mesh);
      return mesh;
    });
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    meshes = made;
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
  }

  // A pointer chooses the field it presses; Enter or Space moves all three.
  container.addEventListener(
    "click",
    (event) => {
      if (!meshes) return;
      if (event.detail) {
        const box = container.getBoundingClientRect();
        const cell = (part) => Math.min(ACROSS - 1, Math.max(0, Math.floor(part * ACROSS)));
        press(cell((event.clientY - box.top) / box.height) * ACROSS + cell((event.clientX - box.left) / box.width));
      } else {
        fields.map((field) => (field + 1) % (ACROSS * ACROSS)).forEach((field, at) => send(at, field));
      }
      rest();
      if (running) tick(performance.now());
      else draw();
    },
    { signal: gone.signal },
  );
  const watcher = new ResizeObserver(resize);
  watcher.observe(container);
  build();

  return {
    update(next) {
      current = next;
      look?.paint(next);
      draw();
    },
    start() {
      running = true;
      if (meshes) tick(performance.now());
    },
    stop() {
      running = false;
      rest();
    },
    dispose() {
      this.stop();
      gone.abort();
      watcher.disconnect();
      for (const mesh of meshes ?? []) mesh.geometry.dispose();
      for (const material of look?.materials ?? []) material.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
