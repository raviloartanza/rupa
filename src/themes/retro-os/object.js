// A floppy disk in a handful of flat faces, drawn coarse. A press turns it over, in
// steps. Swap shape() and the finish stays.
import * as THREE from "three";

// A time in milliseconds: a build tool may write 420ms as .42s.
const ms = (time) => parseFloat(time) * (time.trim().endsWith("ms") ? 1 : 1000);

export function shape(THREE) {
  // Each piece with the number of its paint: 0 body, 1 metal, 2 paper, 3 lines, 4 stripe.
  const pieces = [];
  const box = (width, height, depth, paint, x, y, z) => pieces.push([new THREE.BoxGeometry(width, height, depth).translate(x, y, z), paint]);

  // The case, with its one cut corner.
  const outline = new THREE.Shape();
  outline.moveTo(-1.35, -1.4);
  for (const [x, y] of [[1.35, -1.4], [1.35, 1.1], [1.05, 1.4], [-1.35, 1.4]]) outline.lineTo(x, y);
  pieces.push([new THREE.ExtrudeGeometry(outline, { depth: 0.2, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 1 }).translate(0, 0, -0.1), 0]);

  // Front: the sliding shutter and its slot, the label with its stripe and ruled lines.
  box(1.5, 0.82, 0.05, 1, -0.1, 1.06, 0.15); // a hair over the top edge, as it wraps round it
  box(0.3, 0.56, 0.02, 3, 0.24, 1.04, 0.176);
  box(2.1, 1.42, 0.03, 2, 0, -0.62, 0.145);
  box(2.1, 0.28, 0.02, 4, 0, -0.04, 0.165);
  for (const y of [-0.42, -0.7, -0.98]) box(1.7, 0.05, 0.02, 3, 0, y, 0.165);
  for (const x of [-1.17, 1.17]) box(0.14, 0.14, 0.02, 3, x, -1.2, 0.14);

  // Back: the shutter comes round, and the hub the drive takes hold of.
  box(1.5, 0.82, 0.05, 1, -0.1, 1.06, -0.15);
  pieces.push([new THREE.CylinderGeometry(0.46, 0.46, 0.05, 8).rotateX(Math.PI / 2).translate(0, -0.1, -0.16), 1]);
  box(0.18, 0.18, 0.02, 3, 0, -0.1, -0.19);
  box(0.16, 0.3, 0.02, 3, 0.24, -0.22, -0.145);

  // One geometry of separate triangles, so every face takes the light flat, in groups.
  const geometry = new THREE.BufferGeometry();
  const corners = [];
  for (const [piece, paint] of pieces) {
    const triangles = piece.index ? piece.toNonIndexed() : piece;
    geometry.addGroup(corners.length / 3, triangles.attributes.position.count, paint);
    corners.push(...triangles.attributes.position.array);
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function finish(THREE, tokens) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // In the order of the groups: body, metal, paper, lines, stripe.
  const colours = ["color-accent", "color-shade", "color-sunken", "color-ink-soft", "color-series-2"];
  const material = colours.map(() => new THREE.MeshLambertMaterial({ flatShading: true }));
  // Lit like the windows: from the top left.
  const sky = new THREE.HemisphereLight(0xffffff, 0x777777, 2.4);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-3, 4, 5);
  const paint = (next) => {
    colours.forEach((name, at) => {
      // Any CSS colour, as three.js reads it.
      pen.fillStyle = next[name];
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      material[at].color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    });
  };
  paint(tokens);
  return { material, lights: [sky, sun], paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal });
  let renderer, scene, camera, disk, look;
  let [current, running, visible, frame] = [tokens, true, true, 0];
  const turn = { from: 0, to: 0, at: 0, start: 0 };
  let [lean, nod] = [0, 0];

  function draw() {
    if (!disk) return;
    disk.rotation.set(0.22 + nod, -0.48 + turn.at + lean, 0.05);
    renderer.render(scene, camera);
  }

  // The turn comes in as many steps as the motion tokens give a movement.
  function tick(now) {
    const length = ms(current["duration-move"]) * 2;
    const steps = Number(current["ease-spring"].match(/\d+/)?.[0] ?? 1);
    const done = length ? Math.min(1, Math.max(0, (now - turn.start) / length)) : 1;
    turn.at = turn.from + (turn.to - turn.from) * (done < 1 ? Math.floor(done * steps) / steps : 1);
    draw();
    frame = 0;
    wake();
  }

  // It asks for no further frame once the turn has ended.
  function wake() {
    if (frame || !disk || turn.at === turn.to || !running || !visible || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function press() {
    if (!disk) return;
    Object.assign(turn, { from: turn.at, to: turn.to + Math.PI, start: performance.now() });
    if (!calm.matches) return wake();
    turn.at = turn.to; // under reduced motion it is simply the other side up
    draw();
  }

  const resize = () => {
    if (!disk) return;
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  };

  const painted = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))); // so input is answered between the steps
  async function build() {
    await painted();
    const context = canvas.getContext("webgl2", { alpha: true, antialias: false });
    if (!context || gone.signal.aborted) return; // without WebGL the still stays
    renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(0.5); // coarse on purpose: the stylesheet scales it up unsmoothed
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.translateZ(7.4);
    look = finish(THREE, current);
    await painted();
    const mesh = new THREE.Mesh(shape(THREE), look.material);
    scene.add(mesh, ...look.lights);
    await renderer.compileAsync(scene, camera); // so no frame stalls on a shader
    if (gone.signal.aborted) return;
    disk = mesh;
    look.paint(current);
    resize();
    container.append(canvas);
    container.dataset.live = "";
  }

  // A click is a tap, a press of the mouse, or Enter or Space on the button.
  on(container, "click", press);
  on(document, "visibilitychange", wake);
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches || !running || !visible) return;
    const box = container.getBoundingClientRect();
    // It follows the pointer in notches.
    const notch = (distance, span) => Math.round(Math.max(-1, Math.min(1, (distance / span) * 2)) * 5) / 5;
    const next = [notch(event.clientX - box.left - box.width / 2, window.innerWidth) * 0.3, notch(event.clientY - box.top - box.height / 2, window.innerHeight) * 0.2];
    if (next[0] === lean && next[1] === nod) return;
    [lean, nod] = next;
    draw();
  });
  const watchers = [new IntersectionObserver(([entry]) => wake((visible = entry.isIntersecting))), new ResizeObserver(resize)];
  for (const watcher of watchers) watcher.observe(container);
  build();

  return {
    update(next) {
      current = next;
      look?.paint(next);
      draw();
    },
    start: () => wake((running = true)),
    stop() {
      cancelAnimationFrame(frame);
      [running, frame] = [false, 0];
    },
    dispose() {
      this.stop();
      gone.abort();
      for (const watcher of watchers) watcher.disconnect();
      disk?.geometry.dispose();
      for (const one of look?.material ?? []) one.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
