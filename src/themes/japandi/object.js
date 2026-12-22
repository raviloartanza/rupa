// Four river stones, one on another. The window stands to one side, so their shadow lies on
// the other; as the page is read the sun crosses over and the shadow goes with it. A press
// sets the top stone rocking until it finds its balance again. Nothing else moves.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;

/** From the bottom up: half the width, height, and depth of each stone, and its place off the middle. */
const STONES = [
  [1.15, 0.4, 0.9, 0],
  [0.86, 0.34, 0.72, 0.1],
  [0.64, 0.29, 0.58, -0.09],
  [0.38, 0.24, 0.36, 0.05],
];

export function shape(THREE) {
  // A ball, pressed flat and worn unevenly: a few slow waves over its surface, different
  // for each stone, keep any two from matching.
  return STONES.map(([wide, high, deep], seed) => {
    const geometry = new THREE.IcosahedronGeometry(1, narrow() ? 14 : 22);
    const at = geometry.attributes.position;
    const point = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      point.fromBufferAttribute(at, i).normalize();
      const worn = 1
        + 0.07 * Math.sin(point.x * 2.3 + seed * 1.7) * Math.sin(point.z * 2.9 - seed)
        + 0.04 * Math.sin(point.y * 4.1 + point.x * 3.3 + seed * 4)
        + 0.012 * Math.sin(point.z * 9 + point.y * 7 + seed);
      point.multiplyScalar(worn);
      // A flatter underside, where it rests.
      at.setXYZ(i, point.x * wide, point.y * high * (point.y < 0 ? 0.82 : 1), point.z * deep);
    }
    geometry.computeVertexNormals();
    return geometry;
  });
}

export function finish(THREE, tokens) {
  // Matte stone in soft light, speckled, each a little its own shade.
  const stone = () => new THREE.ShaderMaterial({
    uniforms: { colour: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(-0.6, 0.7, 0.45) } },
    vertexShader: `
      varying vec3 facing, local;
      void main() {
        facing = normalize(mat3(modelMatrix) * normal);
        local = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 colour, sun;
      varying vec3 facing, local;
      float grain(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        vec3 normal = normalize(facing);
        float lit = max(dot(normal, normalize(sun)), 0.0) * 0.55 + (normal.y * 0.5 + 0.5) * 0.5 + 0.12;
        float speckle = 1.0 + (grain(local * 42.0) - 0.5) * 0.14 + (grain(local * 13.0) - 0.5) * 0.07;
        gl_FragColor = vec4(colour * lit * speckle, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const materials = STONES.map(stone);
  // The shadow on the board, long and soft.
  const shadow = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 at; void main() { at = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 at; void main() { gl_FragColor = vec4(0.05, 0.03, 0.0, 0.34 * (1.0 - smoothstep(0.12, 0.5, length(at)))); }",
  });

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Any CSS colour, as the bytes of the screen.
  const read = (value, colour) => {
    pen.fillStyle = value;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  const paint = (next) => {
    const tones = [["japandi-stone", 1], ["japandi-stone", 0.72], ["japandi-clay", 1], ["japandi-stone", 1.3]];
    tones.forEach(([name, lift], i) => {
      read(next[name], materials[i].uniforms.colour.value);
      materials[i].uniforms.colour.value.multiplyScalar(lift);
    });
  };
  paint(tokens);
  return { materials, shadow, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  let renderer, scene, camera, top, shade, look;
  let [current, running, visible, frame, pending, rocked] = [tokens, true, true, 0, 0, 0];

  /** Where the sun stands, from 0 at the head of the page to 1 at its foot. */
  const day = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    return calm.matches || room <= 0 ? 0.22 : Math.min(1, window.scrollY / room);
  };

  function draw() {
    pending = 0;
    if (!top) return;
    const sun = day();
    // The light crosses from the left of the reader to the right, and sinks as it goes.
    for (const material of look.materials) material.uniforms.sun.value.set(-0.9 + 1.8 * sun, 0.95 - 0.5 * sun, 0.5);
    shade.position.x = 0.24 - 0.48 * sun;
    shade.scale.x = 1 + Math.abs(sun - 0.5) * 0.3;
    renderer.render(scene, camera);
  }
  const redraw = () => (pending ||= requestAnimationFrame(draw));

  // The top stone rocks, each swing smaller than the last.
  function rock(now) {
    const t = (now - rocked) / 1000;
    top.rotation.z = 0.28 * Math.sin(t * 6) * Math.exp(-t * 1.3);
    const rests = t > 3.6;
    if (rests) { top.rotation.z = 0; delete container.dataset.rocking; }
    draw();
    frame = rests ? 0 : requestAnimationFrame(rock);
  }
  const rest = () => { cancelAnimationFrame(frame); frame = 0; if (top) top.rotation.z = 0; delete container.dataset.rocking; };

  function resize() {
    if (!top) return;
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    camera.aspect = container.clientWidth / container.clientHeight;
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
    camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    camera.position.set(0, 1.5, 6.2);
    camera.lookAt(0, -0.02, 0);
    look = finish(THREE, current);
    await painted();
    let height = -1.05;
    const stones = shape(THREE).map((geometry, i) => {
      const mesh = new THREE.Mesh(geometry, look.materials[i]);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      mesh.position.set(STONES[i][3], height - min.y - (i && 0.09), 0); // each sinks a little into the one below
      mesh.rotation.y = i * 1.3;
      height = mesh.position.y + max.y;
      scene.add(mesh);
      return mesh;
    });
    shade = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), look.shadow);
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -1.06;
    scene.add(shade);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    top = stones[stones.length - 1];
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
  }

  // A click is a tap, a press of the mouse, or Enter or Space on the button.
  on(container, "click", () => {
    if (!top || !running) return;
    if (calm.matches) {
      top.rotation.y += Math.PI / 3; // no rocking: the stone is simply turned in the hand
      return draw();
    }
    rocked = performance.now();
    container.dataset.rocking = "";
    if (!frame) frame = requestAnimationFrame(rock);
  });
  on(window, "scroll", () => visible && running && !calm.matches && redraw());
  const watchers = [
    new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting) ? redraw() : rest())),
    new ResizeObserver(resize),
  ];
  for (const watcher of watchers) watcher.observe(container);
  build();

  return {
    update(next) {
      current = next;
      if (!top) return;
      look.paint(next);
      draw();
    },
    start() {
      running = true;
      redraw();
    },
    stop() {
      running = false;
      rest();
      cancelAnimationFrame(pending);
      pending = 0;
    },
    dispose() {
      this.stop();
      gone.abort();
      for (const watcher of watchers) watcher.disconnect();
      scene?.traverse((one) => one.geometry?.dispose());
      for (const one of [...(look?.materials ?? []), look?.shadow]) one?.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
