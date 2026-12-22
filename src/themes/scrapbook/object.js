// A paper dart folded from an air letter, every fold drawn with the pen. It turns after the
// pointer; a flick, or a change of data-post on the container, sends it round a loop.
import * as THREE from "three";

// The flat triangles of the dart, nose to the right. `face` says how much light a side takes.
export function shape(THREE) {
  const nose = [1.9, 0, 0];
  const keel = [-1.3, -0.72, 0];
  // The letter lies on a part as if seen from above (up: z) or from the side (up: y).
  const sheet = (corners, up) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(corners.flat(), 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(corners.flatMap((at) => [(at[0] + 1.8) / 3.8, (at[up] + 1.7) / 3.4]), 2));
    return geometry;
  };
  // A wing, folded once, and half the keel, for each side.
  return [1, -1].flatMap((side) => {
    const [spine, fold, tip] = [[-1.5, 0, 0.1 * side], [-1.55, 0.06, 0.75 * side], [-1.7, 0.42, 1.55 * side]];
    return [
      { geometry: sheet([nose, spine, fold], 2), face: "top" },
      { geometry: sheet([nose, fold, tip], 2), face: "turned" },
      { geometry: sheet([nose, keel, spine], 1), face: "under" },
    ];
  });
}

export function finish(THREE, tokens) {
  const card = Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
  const draw = card.getContext("2d");
  const map = new THREE.CanvasTexture(card);
  map.colorSpace = THREE.SRGBColorSpace;
  const paper = (light) => {
    const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    material.color.setScalar(light);
    return material;
  };
  const materials = {
    top: paper(1),
    turned: paper(0.84),
    under: paper(0.66),
    edge: new THREE.LineBasicMaterial(),
    trail: new THREE.LineDashedMaterial({ dashSize: 0.11, gapSize: 0.09 }),
    shadow: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
  };
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const read = (value, colour) => {
    Object.assign(pen, { fillStyle: value }).fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  const paint = (next) => {
    draw.fillStyle = next["scrapbook-paper"];
    draw.fillRect(0, 0, 512, 512);
    draw.fillStyle = next["scrapbook-rule"];
    for (let y = 58; y < 512; y += 46) draw.fillRect(0, y, 512, 4);
    draw.fillStyle = next["scrapbook-margin"];
    draw.fillRect(132, 0, 4, 512);
    // The bars of an air letter, clipped to a band round the sheet.
    draw.save();
    draw.beginPath();
    draw.rect(0, 0, 512, 512);
    draw.rect(46, 46, 420, 420);
    draw.clip("evenodd");
    draw.fillStyle = next["scrapbook-paper"];
    draw.fillRect(0, 0, 512, 512);
    draw.lineWidth = 26;
    for (let x = -512, i = 0; x < 512; x += 52, i++) {
      draw.strokeStyle = next[i % 2 ? "scrapbook-pen" : "color-accent"];
      draw.beginPath();
      draw.moveTo(x, 0);
      draw.lineTo(x + 512, 512);
      draw.stroke();
    }
    draw.restore();
    map.needsUpdate = true;
    read(next["scrapbook-pen"], materials.edge.color);
    read(next["scrapbook-pen-soft"], materials.trail.color);
    read(next["scrapbook-pen"], materials.shadow.color);
  };
  paint(tokens);
  return { materials, map, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 900;
  let renderer, scene, camera, look, glide, plane, shadow;
  let [current, running, visible, frame, last, clock, flight, turned] = [tokens, true, true, 0, 0, 0, 0, false];
  const lean = { x: 0, y: 0 };
  const moving = () => !calm.matches && running && visible;

  /** `flight` runs from 0 to 1 round one loop; at rest it is 0. */
  function draw() {
    if (!plane) return;
    const turn = (flight < 0.5 ? 2 * flight * flight : 1 - 2 * (1 - flight) ** 2) * 2 * Math.PI;
    const still = calm.matches ? 0 : 1;
    glide.position.set(Math.sin(turn) * 0.8, (1 - Math.cos(turn)) * 0.5 + Math.sin(clock / 760) * 0.09 * still, 0);
    glide.rotation.z = turn; // the nose follows the loop
    glide.scale.setScalar(1 - 0.35 * Math.sin(Math.PI * flight)); // further off, so the loop stays in view
    plane.rotation.set(0.85 + Math.sin(clock / 930) * 0.1 * still + lean.y, (turned ? 2.6 : 0.5) + lean.x, 0.3);
    shadow.position.set(glide.position.x, -1.55, 0);
    shadow.rotation.y = plane.rotation.y;
    shadow.scale.setScalar(0.75 - glide.position.y * 0.15);
    renderer.render(scene, camera);
  }

  function tick(now) {
    const step = Math.min(now - last, 50);
    [last, clock] = [now, clock + step];
    if (flight) flight = flight + step / (2 * milliseconds(current["duration-scene"]));
    if (flight >= 1) flight = 0;
    draw();
    frame = moving() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (frame || !moving()) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));
  function flick() {
    // With motion switched off it only shows its other side.
    if (calm.matches) turned = !turned;
    else flight ||= 0.001;
    wake();
  }
  function resize() {
    if (!plane) return;
    const [w, h] = [container.clientWidth, container.clientHeight];
    renderer.setSize(w, h, false);
    Object.assign(camera, { aspect: w / h, zoom: Math.min(1, w / h) });
    camera.updateProjectionMatrix();
    draw();
  }

  const painted = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))); // so input is answered between the steps
  async function build() {
    await painted();
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!context || gone.signal.aborted) return; // without WebGL the still stays
    renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.matchMedia("(max-width: 767px)").matches ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(27, 1, 0.1, 40);
    camera.position.set(0, 2.5, 8.6);
    camera.lookAt(0, -0.15, 0);
    look = finish(THREE, current);
    await painted();

    const folded = new THREE.Group();
    const flat = new THREE.Group(); // its shadow: the same triangles, pressed onto the pad
    for (const { geometry, face } of shape(THREE)) {
      const part = new THREE.Mesh(geometry, look.materials[face]);
      part.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), look.materials.edge));
      folded.add(part);
      if (face !== "under") flat.add(new THREE.Mesh(geometry.clone().scale(1, 0, 1), look.materials.shadow));
    }
    const loop = new THREE.CatmullRomCurve3([[-1.5, -0.55, 0], [-1.95, -0.9, 0], [-1.85, -1.2, 0], [-1.5, -1.05, 0], [-1.7, -0.8, 0], [-2.2, -0.9, 0], [-2.5, -1.25, 0]].map((at) => new THREE.Vector3(...at)));
    const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(loop.getPoints(60)), look.materials.trail);
    trail.computeLineDistances();
    folded.position.x = 0.12; // the wings reach further back than the nose reaches forward
    const lifted = new THREE.Group();
    lifted.add(folded);
    scene.add(lifted, flat, trail);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    [glide, plane, shadow] = [lifted, folded, flat];
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", flick);
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches || !visible) return;
    lean.x = (event.clientX / window.innerWidth - 0.5) * 0.5;
    lean.y = (event.clientY / window.innerHeight - 0.5) * 0.3;
  });
  const posted = new MutationObserver(flick);
  posted.observe(container, { attributeFilter: ["data-post"] });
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
      for (const watcher of [...watchers, posted]) watcher.disconnect();
      scene?.traverse((one) => [one.geometry, one.material].forEach((held) => held?.dispose()));
      look?.map.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
