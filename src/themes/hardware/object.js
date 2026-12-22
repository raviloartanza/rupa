// A machined knob, seen from just in front of it: knurled round the side, spun on a lathe on
// top, so the light lies across it in two wedges. Its pointer goes where data-turn on the
// container says, from 0 (bottom left) to 1 (bottom right), and settles like a detent. The
// light leans toward the mouse. Nothing moves unless one of these asks it to.
import * as THREE from "three";

const RIDGES = 56; // of the knurl
const SWEEP = (270 * Math.PI) / 180; // from the first mark to the last

const narrow = () => window.matchMedia("(max-width: 767px)").matches;

export function shape(THREE) {
  // Half of the knob's outline, radius and height, from the middle of the top to the foot.
  const outline = [[0, 0.4], [0.74, 0.4], [0.8, 0.38], [0.86, 0.32], [0.88, 0.27], [0.9, -0.27], [0.94, -0.31], [1.08, -0.35], [1.12, -0.4], [1.12, -0.5]];
  const geometry = new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), RIDGES * (narrow() ? 4 : 6));
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    if (y > 0.28 || y < -0.28 || Math.hypot(x, z) < 0.85) continue; // only the side is knurled
    const along = (((Math.atan2(z, x) / (2 * Math.PI)) * RIDGES) % 1 + 1) % 1;
    const out = 1 + 0.05 * Math.abs(along - 0.5);
    at.setXYZ(i, x * out, y, z * out);
  }
  return geometry;
}

export function finish(THREE, tokens) {
  // Metal under one lamp from above. The flat of each facet is read from the picture itself,
  // so the knurl stays crisp. On top, the grooves of the lathe throw two wedges of light.
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { steel: { value: new THREE.Color() }, lean: { value: 0 } },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 steel;
      uniform float lean;
      varying vec3 world;
      void main() {
        vec3 normal = normalize(cross(dFdx(world), dFdy(world)));
        vec3 lamp = normalize(vec3(lean - 0.25, 0.8, -0.45));
        vec3 eye = normalize(cameraPosition - world);
        float lit = max(dot(normal, lamp), 0.0);
        vec3 colour = steel * (0.35 + 0.85 * lit);
        float gleam = pow(max(dot(reflect(-lamp, normal), eye), 0.0), 18.0);
        float radius = length(world.xz);
        if (normal.y > 0.95 && radius < 0.76) {
          float across = atan(world.z, world.x) + lean * 1.6 + 0.9;
          gleam = pow(abs(cos(across)), 10.0) * 0.5 + pow(abs(cos(across + 1.2)), 28.0) * 0.18;
          colour = steel * (0.86 + 0.05 * sin(radius * 190.0) + 0.04 * sin(radius * 67.0));
        }
        gl_FragColor = vec4(colour + vec3(gleam * 0.75), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const pointer = new THREE.MeshBasicMaterial();
  // The knob's shadow on the panel, soft at its edge.
  const shadow = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 at; void main() { at = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 at; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.45 * (1.0 - smoothstep(0.34, 0.5, length(at)))); }",
  });

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const paint = (next) => {
    for (const [colour, name] of [[material.uniforms.steel.value, "hardware-steel"], [pointer.color, "color-accent"]]) {
      // Any CSS colour, as the bytes of the screen.
      pen.fillStyle = next[name];
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      colour.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    }
  };
  paint(tokens);
  return { material, pointer, shadow, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal });
  let renderer, scene, camera, knob, line, look;
  let [current, running, visible, frame, last, speed] = [tokens, true, true, 0, 0, 0];
  const aim = () => (0.5 - Number(container.dataset.turn ?? 0.5)) * SWEEP;
  let angle = aim();

  function draw() {
    if (!knob) return;
    knob.rotation.y = angle;
    line.rotation.y = angle;
    renderer.render(scene, camera);
  }

  // A spring that passes the mark a little and comes back: a detent.
  function tick(now) {
    const value = String(current["duration-move"]).trim();
    const move = (parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 500) / 1000;
    const stiff = 9 / move;
    const step = Math.min(now - last, 50) / 1000;
    last = now;
    speed += (aim() - angle) * stiff * stiff * step;
    speed *= Math.exp(-1.3 * stiff * step);
    angle += speed * step;
    const rests = Math.abs(speed) < 0.01 && Math.abs(aim() - angle) < 0.002;
    if (rests) angle = aim();
    draw();
    frame = rests ? 0 : requestAnimationFrame(tick);
  }

  // The pointer has somewhere to go.
  function wake() {
    if (!knob) return;
    if (calm.matches || !running || !visible) {
      angle = aim();
      return draw();
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  function resize() {
    if (!knob) return;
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
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 5.1, 2);
    camera.lookAt(0, -0.1, 0);
    look = finish(THREE, current);
    await painted();
    const body = new THREE.Mesh(shape(THREE), look.material);
    line = new THREE.Group();
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.36), look.pointer);
    mark.position.set(0, 0.42, -0.52);
    line.add(mark);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), look.shadow);
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(0, -0.51, 0.08);
    scene.add(shade, body, line);
    await renderer.compileAsync(scene, camera);
    if (gone.signal.aborted) return;
    knob = body;
    look.paint(current);
    angle = aim();
    container.append(canvas);
    container.dataset.live = "";
    resize();
  }

  on(window, "pointermove", (event) => {
    if (!knob || event.pointerType !== "mouse" || calm.matches || !visible) return;
    look.material.uniforms.lean.value = (event.clientX / window.innerWidth - 0.5) * 0.5;
    if (!frame) draw();
  });
  const watchers = [
    new MutationObserver(wake),
    new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting) ? wake() : rest())),
    new ResizeObserver(resize),
  ];
  watchers[0].observe(container, { attributes: true, attributeFilter: ["data-turn"] });
  watchers[1].observe(container);
  watchers[2].observe(container);
  build();

  return {
    update(next) {
      current = next;
      if (!knob) return;
      look.paint(next);
      draw();
    },
    start() {
      running = true;
      wake();
    },
    stop() {
      running = false;
      rest();
    },
    dispose() {
      this.stop();
      gone.abort();
      for (const watcher of watchers) watcher.disconnect();
      scene?.traverse((one) => one.geometry?.dispose());
      for (const one of [look?.material, look?.pointer, look?.shadow]) one?.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
