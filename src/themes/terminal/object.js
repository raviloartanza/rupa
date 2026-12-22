// A torus drawn in characters. three.js turns it out of sight at one sample to a cell, and a
// second pass sets in each cell the character for the light that fell there. A press holds
// it still, and the next lets it go. Swap shape() and the characters stay.
import * as THREE from "three";

const RAMP = " .,:;=+*#%@"; // from no light to all of it
const COLUMNS = 54; // across the stage, whatever its size, so the picture looks one way
const TALL = 1.6; // a cell is this much taller than it is wide
const REDRAW = 66; // milliseconds between drawings: a terminal redraws, it does not glide

const narrow = () => window.matchMedia("(max-width: 767px)").matches;

export function shape(THREE) {
  return new THREE.TorusGeometry(1, 0.4, narrow() ? 24 : 40, narrow() ? 64 : 112);
}

export function finish(THREE, tokens) {
  // The first pass: the light as grey, for the second to read.
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-2, 3, 2.5);
  const fill = new THREE.AmbientLight(0xffffff, 0.3);

  // The second pass: over the whole picture, a character from the atlas in every cell.
  const glyphs = new THREE.ShaderMaterial({
    blending: THREE.NoBlending,
    uniforms: {
      light: { value: null },
      atlas: { value: null },
      size: { value: new THREE.Vector2() },
      cells: { value: new THREE.Vector2() },
      low: { value: new THREE.Color() },
      high: { value: new THREE.Color() },
      count: { value: RAMP.length },
    },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D light, atlas;
      uniform vec2 size, cells;
      uniform vec3 low, high;
      uniform float count;
      void main() {
        vec2 at = gl_FragCoord.xy / size * cells;
        vec4 seen = texture2D(light, (floor(at) + 0.5) / cells);
        float lit = pow(clamp(seen.r, 0.0, 1.0), 0.55);
        float which = floor(1.0 + lit * (count - 2.0) + 0.5) * step(0.5, seen.a);
        float mark = texture2D(atlas, vec2((which + fract(at.x)) / count, fract(at.y))).a;
        gl_FragColor = vec4(mix(low, high, lit) * mark, mark);
      }`,
  });

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const paint = (next) => {
    for (const [colour, name] of [[glyphs.uniforms.low, "color-ink-soft"], [glyphs.uniforms.high, "color-accent-text"]]) {
      // Any CSS colour, as the bytes of the screen.
      pen.fillStyle = next[name];
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      colour.value.setRGB(r / 255, g / 255, b / 255);
    }
  };
  paint(tokens);
  return { material, glyphs, lights: [key, fill], paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal });
  let renderer, scene, screen, camera, torus, look, target, atlas;
  let [current, running, visible, held, frame, last] = [tokens, true, true, false, 0, 0];
  let [spin, tipX, tipY] = [0, 0, 0];

  function draw() {
    if (!torus) return;
    torus.rotation.set(-0.9 + spin * 0.6 + tipX, 0.45 + spin + tipY, 0); // at rest the hole faces the reader
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, camera);
  }

  function tick(now) {
    if (now - last >= REDRAW) {
      spin += (Math.min(now - last, 200) / 1000) * Number(current["terminal-turn"]);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  // It turns only while it is wanted: in sight, not held, and motion allowed.
  function wake() {
    if (frame || !torus || !running || !visible || held || document.hidden || calm.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  // The characters of the ramp, side by side, in the theme's own face.
  function letter(width, height) {
    const sheet = document.createElement("canvas");
    sheet.width = width * RAMP.length;
    sheet.height = height;
    const pen = sheet.getContext("2d");
    pen.font = `700 ${Math.round(height * 0.84)}px ${current["font-body"]}`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = "white";
    [...RAMP].forEach((mark, at) => pen.fillText(mark, width * (at + 0.5), height / 2));
    atlas?.dispose();
    atlas = new THREE.CanvasTexture(sheet);
    atlas.generateMipmaps = false;
    atlas.minFilter = THREE.LinearFilter;
    look.glyphs.uniforms.atlas.value = atlas;
  }

  function resize() {
    if (!torus) return;
    const [width, height] = [container.clientWidth, container.clientHeight];
    const cell = width / COLUMNS;
    const rows = Math.max(1, Math.round(height / (cell * TALL)));
    renderer.setSize(width, height, false);
    target.setSize(COLUMNS, rows);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const size = renderer.getDrawingBufferSize(look.glyphs.uniforms.size.value);
    look.glyphs.uniforms.cells.value.set(COLUMNS, rows);
    letter(Math.max(1, Math.round(size.x / COLUMNS)), Math.max(1, Math.round(size.y / rows)));
    draw();
  }

  const painted = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))); // so input is answered between the steps
  async function build() {
    await painted();
    const context = canvas.getContext("webgl2", { alpha: true, antialias: false });
    if (!context || gone.signal.aborted) return; // without WebGL the still stays
    renderer = new THREE.WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow() ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.translateZ(6.4);
    look = finish(THREE, current);
    target = new THREE.WebGLRenderTarget(COLUMNS, COLUMNS);
    look.glyphs.uniforms.light.value = target.texture;
    screen = new THREE.Scene();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), look.glyphs);
    sheet.frustumCulled = false;
    screen.add(sheet);
    await painted();
    const mesh = new THREE.Mesh(shape(THREE), look.material);
    scene.add(mesh, ...look.lights);
    await Promise.all([document.fonts.load(`700 16px ${current["font-body"]}`), renderer.compileAsync(scene, camera)]);
    if (gone.signal.aborted) return;
    torus = mesh;
    look.paint(current);
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  // A click is a tap, a press of the mouse, or Enter or Space on the button.
  on(container, "click", () => {
    held = !held;
    container.setAttribute("aria-pressed", String(held));
    if (held) return rest();
    if (!calm.matches) return wake();
    spin += 0.6; // under reduced motion a press turns it one step
    draw();
  });
  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches) return;
    tipY = (event.clientX / window.innerWidth - 0.5) * 0.9;
    tipX = (event.clientY / window.innerHeight - 0.5) * 0.6;
  });
  on(document, "visibilitychange", () => (document.hidden ? rest() : wake()));
  const watchers = [
    new IntersectionObserver(([entry]) => ((visible = entry.isIntersecting) ? wake() : rest())),
    new ResizeObserver(resize),
  ];
  for (const watcher of watchers) watcher.observe(container);
  build();

  return {
    update(next) {
      const face = next["font-body"] !== current["font-body"];
      current = next;
      if (!torus) return;
      look.paint(next);
      if (face) document.fonts.load(`700 16px ${next["font-body"]}`).then(resize);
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
      torus?.geometry.dispose();
      for (const one of [look?.material, look?.glyphs, target, atlas]) one?.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
