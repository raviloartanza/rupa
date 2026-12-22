// A gear stage as a draughtsman draws it: isometric, faces in the paper's colour so hidden lines
// stay hidden, every edge a fine line, numbered balloons, two sizes dimensioned. It stands taken
// apart; a press puts it together, and together it runs; another press takes it apart.
import * as THREE from "three";

const [narrow, X] = [() => window.matchMedia("(max-width: 767px)").matches, Math.PI / 2];

/** A toothed wheel on the x axis: `teeth` around a pitch circle of `radius`. */
function wheel(THREE, teeth, radius, thick, bore, lightened) {
  const [tooth, step] = [(2 * radius) / teeth, (2 * Math.PI) / teeth];
  const [tip, root] = [radius + tooth, radius - 1.25 * tooth];
  const outline = new THREE.Shape();
  const profile = [[root, -0.32], [tip, -0.15], [tip, 0.15], [root, 0.32], [root, 0.5]]; // of one tooth and its gap
  for (let i = 0; i < teeth; i++)
    profile.forEach(([r, part], n) => outline[i + n ? "lineTo" : "moveTo"](r * Math.cos((i + part) * step), r * Math.sin((i + part) * step)));
  const hole = (x, y, r) => outline.holes.push(new THREE.Path().absarc(x, y, r, 0, 2 * Math.PI, true));
  hole(0, 0, bore);
  const [out, size] = [(root + bore) / 2, (root - bore) * 0.24];
  if (lightened) for (let i = 0; i < 5; i++) hole(Math.cos(i * 1.2566) * out, Math.sin(i * 1.2566) * out, size);
  return turned(THREE, outline, thick);
}

function turned(THREE, outline, thick) {
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false, curveSegments: narrow() ? 8 : 16 });
  return geometry.translate(0, 0, -thick / 2).rotateY(X);
}

// Each part: where it sits assembled, where it stands taken apart, how fast it turns against
// the wheel, its number in the parts list with where the balloon hangs, and, if it is round, its
// radius and length, from which its two outline edges are drawn.
export function shape(THREE) {
  const rod = (radius, length) => new THREE.CylinderGeometry(radius, radius, length, narrow() ? 16 : 28).rotateZ(X);
  const collar = () => {
    const ring = new THREE.Shape().absarc(0, 0, 0.3, 0, 2 * Math.PI, false);
    ring.holes.push(new THREE.Path().absarc(0, 0, 0.17, 0, 2 * Math.PI, true));
    return turned(THREE, ring, 0.2);
  };
  return [
    { geometry: wheel(THREE, 32, 1, 0.18, 0.17, true), home: [0, 0, 0], away: [-0.4, 0, 0], spin: 1, number: 1, balloon: [0.25, 1.45, 0] },
    { geometry: wheel(THREE, 12, 0.375, 0.42, 0.09, false), home: [0, -1.375, 0], away: [-0.4, -1.95, 0], spin: -32 / 12, number: 2, balloon: [0.9, -0.15, 0], centre: 1 },
    { geometry: rod(0.09, 1), home: [0, -1.375, 0], away: [-0.4, -1.95, 0], spin: -32 / 12, round: [0.09, 1] },
    { geometry: rod(0.16, 3.6), home: [0, 0, 0], away: [0, 0, 0], spin: 1, number: 3, balloon: [2.05, 0.55, 0], round: [0.16, 3.6] },
    { geometry: new THREE.BoxGeometry(0.5, 0.08, 0.1), home: [0, 0.17, 0], away: [0.45, 0.8, 0], spin: 1, number: 4, balloon: [0.3, 0.55, 0] },
    { geometry: collar(), home: [-0.22, 0, 0], away: [-1.45, 0, 0], spin: 1, number: 5, balloon: [-0.3, -0.75, 0], round: [0.3, 0.2] },
    { geometry: collar(), home: [0.22, 0, 0], away: [1.2, 0, 0], spin: 1, round: [0.3, 0.2] },
  ];
}

export function finish(THREE, tokens) {
  const face = new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const [edge, axis, dim] = [new THREE.LineBasicMaterial(), new THREE.LineDashedMaterial({ dashSize: 0.16, gapSize: 0.05 }), new THREE.LineBasicMaterial()];
  const labels = []; // written again when the colours change
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const read = (value, colour) => {
    Object.assign(pen, { fillStyle: value }).fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  /** A figure, or a number in its balloon, as a flat card that always faces the eye. */
  function label(text, ringed, at) {
    const card = Object.assign(document.createElement("canvas"), { width: ringed ? 96 : 192, height: 96 });
    const map = new THREE.CanvasTexture(card);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true }));
    sprite.scale.set(ringed ? 0.42 : 0.84, 0.42, 1);
    sprite.position.set(...at);
    const write = (next) => {
      const colour = next[ringed ? "color-ink" : "color-accent-text"];
      const draw = card.getContext("2d");
      draw.clearRect(0, 0, card.width, card.height);
      Object.assign(draw, { font: `40px ${next["blueprint-font-figure"] || "monospace"}`, textAlign: "center", textBaseline: "middle", fillStyle: colour, strokeStyle: colour, lineWidth: 4 });
      if (ringed) { draw.beginPath(); draw.arc(48, 48, 40, 0, 2 * Math.PI); draw.stroke(); }
      draw.fillText(text, card.width / 2, 50);
      map.needsUpdate = true;
    };
    labels.push(write);
    return sprite;
  }
  const paint = (next) => {
    for (const [name, material] of [["ground", face], ["ink", edge], ["ink-soft", axis], ["accent-text", dim]]) read(next[`color-${name}`], material.color);
    for (const write of labels) write(next);
  };
  paint(tokens);
  return { face, edge, label, axis, dim, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 420;
  let renderer, scene, camera, look, parts, notes;
  let [current, running, visible, frame, last, apart, turn, together] = [tokens, true, true, 0, 0, 1, 0, false];
  const lean = { x: 0, y: 0 };

  const moving = () => !calm.matches && running && visible && (together || apart !== 1);

  /** `apart` runs from 1, taken apart, to 0, together. */
  function draw() {
    if (!parts) return;
    camera.position.set(3 + lean.x, 2.2 + lean.y, 3.6 - lean.x);
    camera.lookAt(0, -0.2, 0);
    // Where a round part meets the eye at its edge: across the axis and the line of sight.
    const across = new THREE.Vector3(1, 0, 0).cross(camera.getWorldDirection(new THREE.Vector3())).normalize();
    for (const { object, home, away, spin, round, sides } of parts) {
      object.position.set(...home.map((from, i) => from + (away[i] - from) * apart));
      object.rotation.x = turn * spin;
      if (!sides) continue;
      const end = ([along, side]) => new THREE.Vector3((along * round[1]) / 2, 0, 0).addScaledVector(across, side * round[0]).add(object.position);
      sides.geometry.setFromPoints([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(end));
    }
    notes.visible = apart > 0.98;
    renderer.render(scene, camera);
  }

  function tick(now) {
    const [step, goal] = [Math.min(now - last, 50), together ? 0 : 1];
    last = now;
    apart += (goal - apart) * (1 - Math.exp((-4 * step) / milliseconds(current["duration-move"])));
    if (Math.abs(goal - apart) < 0.002) apart = goal;
    if (together && apart < 0.05) turn += step * 0.0006;
    draw();
    frame = moving() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!parts) return;
    if (calm.matches) apart = together ? 0 : 1;
    if (frame || !moving()) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));
  function resize() {
    if (!parts) return;
    const [w, h] = [container.clientWidth, container.clientHeight];
    renderer.setSize(w, h, false);
    const half = 2.85 * Math.max(1, h / w);
    Object.assign(camera, { left: (-half * w) / h, right: (half * w) / h, top: half, bottom: -half });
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
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    look = finish(THREE, current);
    await painted();

    const stroke = (points, material, into = scene) => {
      const line = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p))), material);
      line.computeLineDistances();
      into.add(line);
      return line;
    };
    notes = new THREE.Group(); // balloons and dimensions belong to the parts taken apart
    scene.add(notes);
    const built = shape(THREE).map((part) => {
      const object = new THREE.Mesh(part.geometry, look.face);
      object.add(new THREE.LineSegments(new THREE.EdgesGeometry(part.geometry, 25), look.edge));
      scene.add(object);
      if (part.centre) stroke([[-part.centre, 0, 0], [part.centre, 0, 0]], look.axis, object); // its shaft's, which travels with it
      if (part.number) {
        const at = part.away.map((v, i) => v + part.balloon[i]);
        notes.add(look.label(String(part.number), true, at));
        stroke([part.away, at.map((v, i) => v - part.balloon[i] * 0.16)], look.edge, notes);
      }
      return { ...part, object, sides: part.round && stroke([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], look.edge) };
    });
    stroke([[-2.3, 0, 0], [2.3, 0, 0]], look.axis); // the centre line of the main shaft
    // Along the shaft, and across the wheel.
    stroke([[-1.8, 0.2, 0], [-1.8, 2, 0], [1.8, 0.2, 0], [1.8, 2, 0], [-1.8, 1.9, 0], [1.8, 1.9, 0], [-1.8, 1.9, 0], [-1.6, 1.97, 0], [-1.8, 1.9, 0], [-1.6, 1.83, 0], [1.8, 1.9, 0], [1.6, 1.97, 0], [1.8, 1.9, 0], [1.6, 1.83, 0]], look.dim, notes);
    stroke([[-0.4, 1.06, 0], [-2.15, 1.06, 0], [-0.4, -1.06, 0], [-2.15, -1.06, 0], [-2.05, 1.06, 0], [-2.05, -1.06, 0]], look.dim, notes);
    notes.add(look.label("120", false, [0.9, 2.14, 0]), look.label("Ø68", false, [-2.45, 0, 0])); // millimetres
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    parts = built;
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", () => ((together = !together), wake()));
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches || !visible) return;
    lean.x = (event.clientX / window.innerWidth - 0.5) * 0.9;
    lean.y = (0.5 - event.clientY / window.innerHeight) * 0.6;
    if (!frame) draw();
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
      scene?.traverse((one) => [one.geometry, one.material?.map, one.material].forEach((held) => held?.dispose()));
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
