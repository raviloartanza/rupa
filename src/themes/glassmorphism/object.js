// A ring of thick glass over animals of their own light. The animals are drawn out of sight
// first, so that the ring can read them back bent, each colour by its own amount.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;

export function shape(THREE) {
  // Nine arms hang from the rim of a bell, each a wavy line.
  const [fine, turn, arms] = [narrow() ? 1 : 2, Math.PI * 2, []];
  for (let arm = 0; arm < 9; arm++) {
    const round = (arm / 9) * turn;
    const at = (i) => [Math.cos(round) * 0.9 * (1 - i * 0.035) + Math.sin(i * 0.9 + arm) * 0.07, -0.15 - i * 0.16, Math.sin(round) * 0.9 * (1 - i * 0.035)];
    for (let i = 0; i < 10 + (arm % 3) * 2; i++) arms.push(...at(i), ...at(i + 1));
  }
  return {
    body: new THREE.TorusGeometry(1, 0.4, 40 * fine, 90 * fine),
    bell: new THREE.SphereGeometry(1, 24 * fine, 10 * fine, 0, turn, 0, Math.PI * 0.55),
    arms: new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arms, 3)),
    halo: new THREE.PlaneGeometry(4, 4),
  };
}

export function finish(THREE, tokens) {
  const vertexShader = `
    varying vec3 facing, toEye;
    varying vec2 face;
    uniform float time;
    void main() {
      vec3 p = position;
      p.x += sin(time * 2.0 + p.y * 3.0) * 0.09 * min(p.y, 0.0); // the arms trail
      vec4 seen = modelViewMatrix * vec4(p, 1.0);
      facing = normalMatrix * normal;
      toEye = -seen.xyz;
      face = uv * 2.0 - 1.0;
      gl_Position = projectionMatrix * seen;
    }`;
  const time = { value: 0 }; // one clock for every material
  // An animal: one colour, given with how much of it covers what.
  const living = (fragment) =>
    new THREE.ShaderMaterial({
      vertexShader,
      uniforms: { time, colour: { value: new THREE.Vector3() } },
      fragmentShader: `uniform vec3 colour; varying vec3 facing, toEye; varying vec2 face; void main() { float a = ${fragment}; gl_FragColor = vec4(colour * a, a); }`,
      side: THREE.DoubleSide,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    });
  const bell = "0.16 + 0.8 * pow(1.0 - abs(dot(normalize(facing), normalize(toEye))), 1.4)";
  const animals = [0, 1, 2, 3].map(() => ({ bell: living(bell), arms: living("0.75"), halo: living("0.42 * pow(max(1.0 - length(face), 0.0), 2.0)") }));
  const glass = new THREE.ShaderMaterial({
    vertexShader,
    // The ring writes over what is drawn: what is behind it is read back, bent.
    blending: THREE.NoBlending,
    uniforms: { time, behind: { value: null }, size: { value: new THREE.Vector2(1, 1) }, ...Object.fromEntries(["body", "edge", "lamp", "one", "two"].map((name) => [name, { value: new THREE.Vector3() }])) },
    fragmentShader: `
      uniform sampler2D behind; uniform vec2 size;
      uniform vec3 body, edge, lamp, one, two;
      varying vec3 facing, toEye;
      void main() {
        vec3 n = normalize(facing);
        vec3 eye = normalize(toEye);
        float rim = pow(1.0 - abs(dot(n, eye)), 2.0);
        vec2 at = gl_FragCoord.xy / size;
        vec2 bend = n.xy * 0.16 * vec2(size.y / size.x, 1.0);
        vec4 r = texture2D(behind, at - bend * 1.18), g = texture2D(behind, at - bend), b = texture2D(behind, at - bend * 0.82);
        vec4 through = vec4(r.r, g.g, b.b, max(r.a, max(g.a, b.a)));
        float glint = pow(max(dot(reflect(-normalize(vec3(-0.5, 0.7, 0.6)), n), eye), 0.0), 36.0) + 0.6 * pow(max(dot(reflect(-normalize(vec3(0.7, -0.5, 0.45)), n), eye), 0.0), 60.0);
        float a = clamp(0.14 + rim * 0.8, 0.0, 1.0);
        vec3 own = mix(body, mix(edge, mix(one, two, n.x * 0.5 + 0.5), 0.55), smoothstep(0.0, 0.6, rim));
        vec3 colour = through.rgb * (1.0 - a * 0.6) + own * a + lamp * glint;
        gl_FragColor = vec4(colour, clamp(through.a + a * (1.0 - through.a) + glint, 0.0, 1.0));
      }`,
  });

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const paint = (next) => {
    const bytes = (name) => {
      Object.assign(pen, { fillStyle: next[name] }).fillRect(0, 0, 1, 1);
      return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((byte) => byte / 255);
    };
    const set = (material, uniform, name) => material.uniforms[uniform].value.fromArray(bytes(name));
    for (const [i, animal] of animals.entries()) for (const material of Object.values(animal)) set(material, "colour", `glassmorphism-glow-${"abcd"[i]}`);
    // On dark water the edge of the glass shines; on pale water it is drawn.
    const edge = bytes("color-ground")[1] < 0.5 ? "glassmorphism-light" : "color-ink-soft";
    for (const [uniform, name] of [["body", "color-accent"], ["edge", edge], ["lamp", "glassmorphism-light"], ["one", "glassmorphism-glow-a"], ["two", "glassmorphism-glow-b"]]) set(glass, uniform, name);
  };
  paint(tokens);
  return { glass, animals, time, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  let renderer, target, deep, front, camera, ring, look, geometry, swimmers;
  let [current, running, visible, frame, last, age, turn, speed, flex, held, from] = [tokens, true, true, 0, 0, 0, 0, 0, 0, null, 0];
  const lean = [0, 0]; // where the mouse is, from the middle of the window
  // Each animal behind the ring: across, up, back, size.
  const places = [[-0.7, 0.62, -1.1, 0.56], [0.86, -0.28, -1.5, 0.48], [0.1, 0.02, -2.6, 0.42], [-0.6, -0.86, -0.9, 0.24]];

  function draw() {
    if (!ring) return;
    look.time.value = age;
    for (const [i, animal] of swimmers.entries()) {
      const [x, y, z, size] = places[i];
      const stroke = Math.sin(age * 2.4 + i * 1.7);
      animal.position.set(x + Math.sin(age * 0.3 + i) * 0.14, y + Math.sin(age * 0.55 + i * 2) * 0.2, z);
      animal.rotation.z = Math.sin(age * 0.4 + i * 3) * 0.25;
      animal.scale.set(size * (1 - stroke * 0.09), size * (1 + stroke * 0.08), size);
    }
    const squash = flex * Math.sin(age * 14) * 0.14;
    ring.rotation.set(0.42 + lean[1] * 0.7 + Math.sin(age * 0.5) * 0.08, -0.3 + lean[0] * 0.9 + turn, turn * 0.3);
    ring.scale.set(1 + squash, 1 - squash, 1);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(deep, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(deep, camera);
    renderer.clearDepth();
    renderer.render(front, camera);
  }

  function tick(now) {
    const step = Math.min(now - (last || now), 50); // both times are the frame clock's own
    last = now;
    [age, turn] = [age + step / 1000, turn + step * speed];
    [speed, flex] = [speed * Math.exp(-step / 500), flex * Math.exp(-step / 350)];
    draw();
    const rests = container.dataset.rest !== undefined && flex < 0.02 && Math.abs(speed) < 0.0002; // asked to rest, and still
    frame = running && visible && !calm.matches && !rests ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!ring || frame) return;
    if (calm.matches || !running || !visible) return draw();
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));

  function resize() {
    if (!ring) return;
    const [w, h] = [container.clientWidth, container.clientHeight];
    renderer.setSize(w, h, false);
    target.setSize(canvas.width, canvas.height);
    look.glass.uniforms.size.value.set(canvas.width, canvas.height);
    // Far enough back for the ring to fit a box of any shape.
    [camera.aspect, camera.position.z] = [w / h, 5 / Math.min(1, w / h)];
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
    renderer.autoClear = false;
    look = finish(THREE, current);
    target = new THREE.WebGLRenderTarget(1, 1);
    look.glass.uniforms.behind.value = target.texture;
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    await painted();
    geometry = shape(THREE);
    swimmers = look.animals.map((one) => new THREE.Group().add(new THREE.Mesh(geometry.halo, one.halo), new THREE.Mesh(geometry.bell, one.bell), new THREE.LineSegments(geometry.arms, one.arms)));
    deep = new THREE.Scene().add(...swimmers);
    ring = new THREE.Mesh(geometry.body, look.glass);
    front = new THREE.Scene().add(ring);
    await renderer.compileAsync(deep, camera);
    await renderer.compileAsync(front, camera);
    if (gone.signal.aborted) return;
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(window, "pointermove", (event) => {
    if (calm.matches || !visible) return;
    if (held !== null) {
      speed = Math.max(-0.008, Math.min(0.008, (event.clientX - held) * 0.0003));
      held = event.clientX;
      wake();
    }
    if (event.pointerType !== "mouse") return;
    [lean[0], lean[1]] = [event.clientX / window.innerWidth - 0.5, event.clientY / window.innerHeight - 0.5];
  });
  on(container, "pointerdown", (event) => (from = held = event.clientX));
  for (const type of ["pointerup", "pointercancel"]) on(window, type, () => (held = null));
  on(container, "click", (event) => {
    if (calm.matches || (event.detail && Math.abs(event.clientX - from) > 8)) return; // the end of a drag is no press
    flex = 1;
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
      for (const one of Object.values(geometry ?? {})) one.dispose();
      for (const one of [look?.glass, target, ...(look?.animals ?? []).flatMap(Object.values)]) one?.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
