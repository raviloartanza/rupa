// A beacon of bent tube: a pyramid of light turning over the road and sending rings out across
// the floor. A press, or a change of data-post or data-tune on the container, sends a pulse.
import * as THREE from "three";

// Straight runs of tube, each from one point to another; "main" is lit in the accent, "echo" in
// the second tube. About 2.4 wide, from y = -0.9 to 1.35.
export function shape(THREE) {
  const tip = new THREE.Vector3(0, 1.35, 0);
  const corners = [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]].map(([x, z]) => new THREE.Vector3(x, -0.75, z));
  // A square of tube the given share of the way from the base to the tip.
  const square = (share) => corners.map((corner) => corner.clone().lerp(tip, share));
  return [
    ...corners.map((from) => ({ from, to: tip, tube: "main" })),
    ...[[0, "main"], [0.34, "echo"], [0.66, "echo"]].flatMap(([share, tube]) => square(share).map((from, i, round) => ({ from, to: round[(i + 1) % 4], tube }))),
  ];
}

/** A lit tube is a bright core in a wider, faint halo. `rings` fade one by one, so each has its own. */
export function finish(THREE, tokens) {
  const lit = () => new THREE.MeshBasicMaterial();
  const faint = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const materials = { main: lit(), mainHalo: faint(), echo: lit(), echoHalo: faint(), rings: [faint(), faint(), faint(), faint()] };
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const read = (value, colour) => {
    Object.assign(pen, { fillStyle: value }).fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    return colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  const white = new THREE.Color(1, 1, 1);
  const paint = (next) => {
    // At night the core runs white-hot and halos add their light; by day they are tints.
    const night = next.scheme === "dark";
    for (const [name, token] of [["main", "color-accent"], ["echo", "color-series-2"]]) {
      read(next[token], materials[name].color).lerp(white, night ? 0.18 : 0);
      const halo = materials[`${name}Halo`];
      read(next[token], halo.color);
      halo.userData.glow = night ? 0.2 : 0.14;
    }
    materials.rings.forEach((ring, i) => read(next[i % 2 ? "color-series-2" : "color-accent"], ring.color));
    for (const soft of [materials.mainHalo, materials.echoHalo, ...materials.rings]) {
      soft.blending = night ? THREE.AdditiveBlending : THREE.NormalBlending;
      soft.needsUpdate = true;
    }
  };
  paint(tokens);
  return { materials, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 1100;
  let renderer, scene, camera, look, beacon, rings;
  let [current, running, visible, frame, last, clock, pulse, turned, lean] = [tokens, true, true, 0, 0, 0, 0, 0, 0];
  const moving = () => !calm.matches && running && visible;

  /** `pulse` runs from 0 to 1 after a press; at rest it is 0. */
  function draw() {
    if (!beacon) return;
    const still = calm.matches ? 0 : 1;
    const flare = Math.sin(Math.PI * pulse);
    beacon.rotation.y = 0.62 + turned + (clock / 4200 + lean) * still;
    beacon.position.y = Math.sin(clock / 800) * 0.07 * still;
    beacon.scale.setScalar(1 + flare * 0.1);
    for (const name of ["mainHalo", "echoHalo"]) look.materials[name].opacity = look.materials[name].userData.glow * (1 + flare * 2);
    rings.forEach((ring, i) => {
      // Three broadcast without end; the fourth is the pulse.
      const out = i < 3 ? (clock / (milliseconds(current["duration-scene"]) * 3) + i / 3) % 1 : pulse;
      ring.scale.setScalar(0.5 + out * 1.7);
      ring.material.opacity = i < 3 ? (1 - out) * 0.7 : flare;
    });
    renderer.render(scene, camera);
  }

  function tick(now) {
    const step = Math.min(now - last, 50);
    [last, clock] = [now, clock + step];
    if (pulse) pulse += step / milliseconds(current["duration-scene"]);
    if (pulse >= 1) pulse = 0;
    draw();
    frame = moving() ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (frame || !moving()) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));
  function send() {
    // With motion switched off it only turns to its next face.
    if (calm.matches) turned += Math.PI / 6;
    else pulse ||= 0.001;
    wake();
  }
  function resize() {
    if (!beacon) return;
    const [w, h] = [container.clientWidth, container.clientHeight];
    renderer.setSize(w, h, false);
    Object.assign(camera, { aspect: w / h, zoom: Math.min(1, w / h) });
    camera.updateProjectionMatrix();
    draw();
  }

  /** The shape's runs as tubes, with a bead where they meet. */
  function bend() {
    const group = new THREE.Group();
    const up = new THREE.Vector3(0, 1, 0);
    const bead = new THREE.SphereGeometry(0.05, 10, 8);
    for (const { from, to, tube } of shape(THREE)) {
      const along = to.clone().sub(from);
      for (const [radius, name] of [[0.026, tube], [0.085, `${tube}Halo`]]) {
        const run = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, along.length(), 8, 1, true), look.materials[name]);
        run.position.copy(from).addScaledVector(along, 0.5);
        run.quaternion.setFromUnitVectors(up, along.clone().normalize());
        group.add(run);
      }
      for (const end of [from, to]) {
        const joint = new THREE.Mesh(bead, look.materials[tube]);
        joint.position.copy(end);
        group.add(joint);
      }
    }
    return group;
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
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    camera.position.set(0, 1.5, 8.2);
    camera.lookAt(0, 0, 0);
    look = finish(THREE, current);
    await painted();

    const tubes = bend();
    const hoop = new THREE.TorusGeometry(1, 0.012, 6, 72).rotateX(Math.PI / 2);
    const waves = look.materials.rings.map((material) => {
      const wave = new THREE.Mesh(hoop, material);
      wave.position.y = -1.2;
      return wave;
    });
    scene.add(tubes, ...waves);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    [beacon, rings] = [tubes, waves];
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(container, "click", send);
  on(window, "pointermove", (event) => {
    if (event.pointerType === "mouse") lean = (event.clientX / window.innerWidth - 0.5) * 1.2;
  });
  const asked = new MutationObserver(send);
  asked.observe(container, { attributeFilter: ["data-post", "data-tune"] });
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
      for (const watcher of [...watchers, asked]) watcher.disconnect();
      scene?.traverse((one) => [one.geometry, one.material].forEach((held) => held?.dispose()));
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
