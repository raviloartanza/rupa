// A blob of liquid metal. Slow waves run through it, it swells toward the pointer, a drop pinches
// off and is taken back, and a press splashes it where it was touched. It mirrors a room painted
// in code: a pale sky, a hard horizon, a floor in the accent colour, and a few lamps, which turn
// with the pointer. mount(container, tokens) draws it, and returns update, start, stop, dispose.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;
const RADIUS = 1.6;

/** The two balls of metal. The waves move each vertex along the line from the centre. */
export function shape(THREE) {
  const [across, down] = narrow() ? [72, 54] : [128, 96];
  return [
    { name: "body", geometry: new THREE.SphereGeometry(RADIUS, across, down), material: "metal" },
    { name: "drop", geometry: new THREE.SphereGeometry(0.34, 32, 24), material: "metal" },
  ];
}

// A perfect mirror needs no light: each point shows the part of the painted room that it reflects.
// Reading that picture directly, with turn to slide it round, keeps the mirror light on a phone.
const MIRROR = {
  vertexShader: `varying vec3 way; varying vec3 face;
void main() { way = (modelViewMatrix * vec4(position, 1.0)).xyz; face = normalMatrix * normal; gl_Position = projectionMatrix * vec4(way, 1.0); }`,
  fragmentShader: `uniform sampler2D room; uniform vec2 turn; varying vec3 way; varying vec3 face;
void main() { vec3 back = reflect(normalize(way), normalize(face)); gl_FragColor = texture2D(room, vec2(atan(back.z, back.x) / 6.2832, asin(clamp(back.y, -1.0, 1.0)) / 3.1416) + 0.5 + turn); }`,
};

export function finish(THREE, tokens) {
  const room = Object.assign(document.createElement("canvas"), { width: 512, height: 256 });
  const pen = room.getContext("2d");
  // No mipmaps: they would draw a seam where the room closes round.
  const map = Object.assign(new THREE.CanvasTexture(room), { wrapS: THREE.RepeatWrapping, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const metal = new THREE.ShaderMaterial({ ...MIRROR, uniforms: { room: { value: map }, turn: { value: new THREE.Vector2() } } });
  const paint = (next) => {
    const colour = (name) => next[name === "accent" ? "color-accent" : `y2k-chrome-${name}`];
    const sky = pen.createLinearGradient(0, 0, 0, room.height);
    for (const [at, name] of [[0, "shine"], [0.3, "silver"], [0.49, "shade"], [0.5, "on"], [0.57, "accent"], [0.78, "silver"], [1, "shine"]]) sky.addColorStop(at, colour(name));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, room.width, room.height);
    // Lamps give a mirror its glints: two tall ones and a lime strip near the floor.
    for (const [name, ...box] of [["shine", 96, 36, 34, 88], ["shine", 340, 50, 12, 96], ["lime", 180, 168, 96, 14]]) {
      pen.fillStyle = colour(name);
      pen.fillRect(...box);
    }
    // The accent's lamp is an arch that thins and fades out at both ends, so it lies on the metal.
    pen.fillStyle = colour("accent");
    for (let t = 0.02; t < 1; t += 0.02) {
      const swell = Math.sin(Math.PI * t);
      pen.globalAlpha = 0.22 * swell;
      pen.beginPath(), pen.arc(362 + 148 * t, 106 - 92 * t * (1 - t), 9 * swell, 0, 7), pen.fill();
    }
    pen.globalAlpha = 1;
    map.needsUpdate = true;
  };
  paint(tokens);
  return { metal, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  let renderer, scene, camera, look, body, drop, rest;
  // The clock starts where the drop is out, so that a still frame shows it.
  let [current, running, visible, frame, last, time, splash] = [tokens, true, true, 0, 0, 2.4, 0];
  const aim = new THREE.Vector2();
  const gaze = new THREE.Vector2();
  const hit = new THREE.Vector3(0, 0, 1); // where the last press landed
  const away = new THREE.Vector3(); // where the drop goes

  /** Every swelling of the surface: a direction, how high, and how narrow. */
  function swells(pull) {
    const list = [[0.13, 4, 0.5, 0], [-0.09, 3, 0.37, 2.1], [0.1, 6, 0.71, 4.2], [0.07, 5, 0.53, 1.3], [-0.06, 8, 0.9, 5.4]].map(([high, narrowness, pace, from]) => {
      const [a, b] = [time * pace + from, Math.sin(time * pace * 0.7 + from * 2)];
      return [new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), high, narrowness];
    });
    const toward = new THREE.Vector3(gaze.x * 2, gaze.y * 2, 0.8).normalize();
    list.push([toward, Math.min(0.24, gaze.length() * 0.6), 9], [away, 0.36 * pull, 14]);
    return list;
  }

  /** Moves every vertex of the body, and turns its normal to suit, so the mirror bends with it. */
  function liquid(pull) {
    const list = swells(pull);
    const { position, normal } = body.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [px, py, pz] = [rest.position[i * 3], rest.position[i * 3 + 1], rest.position[i * 3 + 2]];
      const length = Math.hypot(px, py, pz);
      const [x, y, z] = [px / length, py / length, pz / length];
      let [height, gx, gy, gz] = [0, 0, 0, 0]; // how far out, and which way the slope falls
      const lean = (c, slope, along) => {
        gx += slope * (c.x - along * x);
        gy += slope * (c.y - along * y);
        gz += slope * (c.z - along * z);
      };
      for (const [c, high, narrowness] of list) {
        const along = x * c.x + y * c.y + z * c.z;
        const rise = high * Math.exp(narrowness * (along - 1));
        height += rise;
        lean(c, rise * narrowness, along);
      }
      if (splash > 0.01) {
        const along = Math.min(0.999, Math.max(-0.999, x * hit.x + y * hit.y + z * hit.z));
        const angle = Math.acos(along);
        const wave = splash * 0.13 * Math.exp(-1.5 * angle);
        const phase = 11 * angle - (1 - splash) * 24;
        height += wave * Math.sin(phase);
        lean(hit, -(wave * (11 * Math.cos(phase) - 1.5 * Math.sin(phase))) / Math.sin(angle), along);
      }
      position.setXYZ(i, px * (1 + height), py * (1 + height), pz * (1 + height));
      const nx = rest.normal[i * 3] - gx / (1 + height);
      const ny = rest.normal[i * 3 + 1] - gy / (1 + height);
      const nz = rest.normal[i * 3 + 2] - gz / (1 + height);
      const size = Math.hypot(nx, ny, nz);
      normal.setXYZ(i, nx / size, ny / size, nz / size);
    }
    position.needsUpdate = normal.needsUpdate = true;
  }

  function draw() {
    if (!body) return;
    // The drop leaves the body, hangs away from it, and comes home.
    const out = Math.max(0, Math.sin(time * 0.55)) ** 1.4;
    away.set(Math.cos(time * 0.23 + 0.2), Math.sin(time * 0.23 + 0.2) * 0.9, 0.3).normalize();
    drop.position.copy(away).multiplyScalar(RADIUS * 0.7 + out * 1.1);
    liquid(Math.max(0, 1 - Math.abs(out - 0.32) * 2.6));
    look.metal.uniforms.turn.value.set(gaze.x * 0.25 + Math.sin(time * 0.2) * 0.05, gaze.y * 0.22);
    renderer.render(scene, camera);
  }

  function tick(now) {
    const step = Math.min(now - last, 40) / 1000;
    last = now;
    time += step;
    splash *= Math.exp(-step * 2.2);
    gaze.lerp(aim, 1 - Math.exp(-step * 5));
    draw();
    frame = running && visible && !calm.matches ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!body) return;
    if (calm.matches || !running || !visible) return draw();
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const pause = () => (cancelAnimationFrame(frame), (frame = 0));
  function resize() {
    if (!body) return;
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
    camera.position.z = 10;
    look = finish(THREE, current);
    await painted();

    const [main, small] = shape(THREE).map((part) => new THREE.Mesh(part.geometry, look[part.material]));
    scene.add(main, small);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    rest = { position: main.geometry.attributes.position.array.slice(), normal: main.geometry.attributes.normal.array.slice() };
    [body, drop] = [main, small];
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", (event) => {
    const box = container.getBoundingClientRect();
    // A key press has no place of its own: it lands in the middle.
    const [x, y] = event.detail ? [((event.clientX - box.x) / box.width) * 2 - 1, 1 - ((event.clientY - box.y) / box.height) * 2] : [0, 0];
    hit.set(x, y, Math.sqrt(Math.max(0.1, 1 - x * x - y * y))).normalize();
    splash = calm.matches ? 0 : 1;
    wake();
  });
  on(window, "pointermove", (event) => {
    if (calm.matches || !visible) return;
    const box = container.getBoundingClientRect();
    const near = (value) => Math.max(-0.5, Math.min(0.5, value));
    aim.set(near((event.clientX - box.x - box.width / 2) / window.innerWidth), near((box.y + box.height / 2 - event.clientY) / window.innerHeight));
  });
  const watchers = [new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting) ? wake() : pause())), new ResizeObserver(resize)];
  for (const watcher of watchers) watcher.observe(container);
  build();

  return {
    update: (next) => ((current = next), look?.paint(next), draw()),
    start: () => ((running = true), wake()),
    stop: () => ((running = false), pause()),
    dispose() {
      this.stop();
      gone.abort();
      for (const watcher of watchers) watcher.disconnect();
      scene?.traverse((one) => one.geometry?.dispose());
      look?.metal.uniforms.room.value.dispose();
      look?.metal.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
