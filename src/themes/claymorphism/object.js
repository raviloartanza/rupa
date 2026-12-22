// A soft clay cloud that dents where it is pressed and swells back. Swap shape() for
// another object and the clay stays. mount(container, tokens) fills the container; tokens
// holds the custom properties without dashes: { "color-accent": "oklch(...)", ... }.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches; // lighter on a phone

export function shape(THREE) {
  // A sphere of triangles with shared corners, so it stays smooth when dented.
  const t = (1 + Math.sqrt(5)) / 2;
  const corners = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const points = corners.map((corner) => new THREE.Vector3(...corner).normalize());
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let level = 0; level < (narrow() ? 4 : 5); level++) {
    const made = new Map();
    const middle = (a, b) => {
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (!made.has(key)) made.set(key, points.push(points[a].clone().add(points[b]).normalize()) - 1);
      return made.get(key);
    };
    const split = (a, b, c, ab = middle(a, b), bc = middle(b, c), ca = middle(c, a)) => [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    faces = faces.flatMap((face) => split(...face));
  }

  // The cloud: puffs that melt into one another on a flat base. Each is x, y, z, radius.
  const puffs = [[0.02, -0.12, 0, 0.78], [-0.34, 0.42, 0, 0.66], [0.56, 0.2, 0.02, 0.54], [-1.02, -0.2, 0.05, 0.5], [1.12, -0.22, 0, 0.46], [0.42, -0.2, 0.34, 0.54], [-0.56, -0.22, 0.32, 0.52]];
  const melt = (a, b, k) => Math.min(a, b) - Math.max(k - Math.abs(a - b), 0) ** 2 / (4 * k);
  const distance = ({ x, y, z }) => -melt(-puffs.reduce((d, [px, py, pz, r]) => melt(d, Math.hypot(x - px, y - py, z - pz) - r, 0.16), 9), y + 0.62, 0.34);
  // Each corner walks in from outside until it meets the cloud.
  const probe = new THREE.Vector3();
  for (const point of points) {
    let reach = 2.4;
    for (let step = 0, d = 1; step < 48 && d > 0.002; step++) reach -= d = distance(probe.copy(point).multiplyScalar(reach));
    point.multiplyScalar(reach);
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  geometry.setIndex(faces.flat());
  geometry.computeVertexNormals();
  return geometry;
}

export function finish(THREE, tokens) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const material = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
  // Lit like the clay around it: from the top left, the accent bounced back from below.
  const sky = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.7);
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  const bounce = new THREE.DirectionalLight(0xffffff, 0.7);
  sun.position.set(-3, 4, 3);
  bounce.position.set(3, -2.5, 2);
  const paint = (next) => {
    // Any CSS colour, as three.js reads it.
    pen.fillStyle = next["color-accent"];
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    const accent = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    material.color.copy(accent).lerp(new THREE.Color(1, 1, 1), 0.3);
    material.emissive.copy(accent).multiplyScalar(0.05);
    sky.groundColor.copy(accent);
    bounce.color.copy(accent);
  };
  paint(tokens);
  return { material, lights: [sky, sun, bounce], paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal });
  let renderer, scene, camera, cloud, look, rest, normals, healing;
  let [current, running, visible, frame, last] = [tokens, true, true, 0, 0];

  // Each moves as a spring from its value to its target.
  const spring = (value = 0) => ({ value, speed: 0, target: 0 });
  const [dent, fall, turn, tilt] = [spring(), spring(0.8), spring(), spring()];
  const dented = new THREE.Vector3(0, 0, 1);
  const advance = (s, stiffness, damping, time) => {
    s.speed += ((s.target - s.value) * stiffness - s.speed * damping) * time;
    s.value += s.speed * time;
    return Math.abs(s.speed) > 0.004 || Math.abs(s.target - s.value) > 0.002;
  };

  function draw() {
    const position = cloud.geometry.attributes.position;
    for (let i = 0; i < rest.length; i += 3) {
      const push = dent.value * Math.exp(-((rest[i] - dented.x) ** 2 + (rest[i + 1] - dented.y) ** 2 + (rest[i + 2] - dented.z) ** 2) / 0.3);
      for (let axis = i; axis < i + 3; axis++) position.array[axis] = rest[axis] - normals[axis] * push;
    }
    position.needsUpdate = true;
    cloud.geometry.computeVertexNormals();
    const squash = dent.value * 0.2 - fall.speed * 0.045; // wider when pushed in, taller as it falls
    cloud.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
    cloud.position.y = fall.value;
    cloud.rotation.set(tilt.value, turn.value, 0);
    renderer.render(scene, camera);
  }

  function wake() {
    if (frame || !cloud || !running || !visible || document.hidden || calm.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // It asks for no further frame once every spring has come to rest.
  function tick(now) {
    const time = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    const damping = 18 - Number(current["claymorphism-squash"]) * 130; // less squash, quieter clay
    const moving = [advance(dent, 190, damping, time), advance(fall, 130, damping, time), advance(turn, 40, 11, time), advance(tilt, 40, 11, time)];
    draw();
    frame = moving.includes(true) ? requestAnimationFrame(tick) : 0;
  }

  // Under reduced motion a change is drawn once, as it ends.
  function dentTo(depth) {
    dent.target = depth;
    if (!calm.matches) return wake();
    dent.value = depth;
    draw();
  }

  // At a point of the screen, or at the front of the cloud when there is none.
  function press(x, y) {
    if (!cloud) return;
    const box = canvas.getBoundingClientRect();
    const aim = x === undefined ? new THREE.Vector2() : new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(aim, camera);
    const [hit] = ray.intersectObject(cloud);
    if (!hit) return;
    dented.copy(cloud.worldToLocal(hit.point));
    clearTimeout(healing);
    dentTo(0.36);
  }

  // The dent is kept for a moment, then the cloud swells back.
  function release() {
    if (!dent.target) return;
    clearTimeout(healing);
    healing = setTimeout(() => dentTo(0), parseFloat(current["duration-hold"]));
  }

  const resize = () => {
    if (!cloud) return;
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  };

  async function build() {
    await new Promise((resolve) => setTimeout(resolve)); // let the input that asked for it paint
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!context || gone.signal.aborted) return; // without WebGL the still stays
    renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow() ? 1.5 : 2));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.translateZ(7.6);
    look = finish(THREE, current);
    const geometry = shape(THREE);
    [rest, normals] = ["position", "normal"].map((name) => geometry.attributes[name].array.slice());
    const mesh = new THREE.Mesh(geometry, look.material);
    scene.add(mesh, ...look.lights);
    await renderer.compileAsync(scene, camera); // so no frame stalls on a shader
    if (gone.signal.aborted) return;
    cloud = mesh;
    look.paint(current);
    if (calm.matches) fall.value = 0;
    resize();
    container.append(canvas);
    container.dataset.live = "";
    wake();
  }

  on(container, "pointerdown", (event) => press(event.clientX, event.clientY));
  // Enter or Space on a button arrives as a click with no pointer.
  on(container, "click", (event) => {
    if (event.detail) return;
    press();
    release();
  });
  for (const type of ["pointerup", "pointercancel"]) on(window, type, release);
  on(document, "visibilitychange", wake);
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const box = container.getBoundingClientRect();
    turn.target = THREE.MathUtils.clamp((event.clientX - box.left - box.width / 2) / window.innerWidth, -0.5, 0.5);
    tilt.target = THREE.MathUtils.clamp((event.clientY - box.top - box.height / 2) / window.innerHeight, -0.5, 0.5) * 0.5;
    wake();
  });
  const watchers = [new IntersectionObserver(([entry]) => wake((visible = entry.isIntersecting))), new ResizeObserver(resize)];
  for (const watcher of watchers) watcher.observe(container);
  build();

  return {
    update(next) {
      current = next;
      look?.paint(next);
      if (cloud) draw();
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
      clearTimeout(healing);
      cloud?.geometry.dispose();
      look?.material.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
