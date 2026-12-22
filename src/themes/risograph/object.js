// A ringed planet printed in two inks. It is drawn out of sight as two densities, one a drum, then
// printed as two halftone screens at different angles, the second a little off the first: where
// both inks lie they make a third. A drag turns it, the mouse slips the drums, a press reprints it.
import * as THREE from "three";

const narrow = () => window.matchMedia("(max-width: 767px)").matches;

export function shape(THREE) {
  const fine = narrow() ? 1 : 2;
  return {
    body: new THREE.SphereGeometry(1, 32 * fine, 24 * fine),
    band: new THREE.RingGeometry(1.34, 1.96, 48 * fine, 1).rotateX(Math.PI / 2),
  };
}

export function finish(THREE, tokens) {
  // Densities: red is what the first drum prints, green what the second prints.
  const vertexShader = "varying vec3 own; varying vec3 facing; void main() { own = position; facing = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  const body = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: `
      varying vec3 own;
      varying vec3 facing;
      void main() {
        float lit = dot(normalize(facing), normalize(vec3(-0.55, 0.6, 0.65)));
        float stripe = smoothstep(0.0, 0.35, sin(own.y * 11.0 + sin(own.x * 3.0 + own.z * 4.0) * 0.8));
        float storm = 1.0 - smoothstep(0.2, 0.3, length(own - vec3(0.45, -0.35, 0.82)));
        float one = clamp(0.9 - max(lit, 0.0) * 0.85 + stripe * 0.25 - storm, 0.05, 1.0);
        float two = clamp(smoothstep(0.4, -0.35, lit) + stripe * 0.22 + storm, 0.0, 1.0);
        gl_FragColor = vec4(one, two, 0.0, 1.0);
      }`,
  });
  // The ring adds its inks to what lies behind it, so that it overprints the planet.
  const band = new THREE.ShaderMaterial({
    vertexShader,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    fragmentShader: `
      varying vec3 own;
      void main() {
        float r = length(own.xz);
        float gap = step(0.05, abs(r - 1.7));
        gl_FragColor = vec4(step(r, 1.52) * 0.5, (0.45 + 0.35 * step(0.0, sin(r * 38.0))) * gap, 0.0, 1.0);
      }`,
  });
  // The press: two dot screens over the densities, each laid where its drum lands.
  const print = new THREE.ShaderMaterial({
    blending: THREE.NoBlending,
    uniforms: {
      map: { value: null },
      one: { value: new THREE.Vector3() },
      two: { value: new THREE.Vector3() },
      screened: { value: 0 },
      cell: { value: 6 },
      slip: { value: new THREE.Vector2() },
      size: { value: new THREE.Vector2(1, 1) },
      done: { value: new THREE.Vector2(1, 1) }, // how far across each drum has printed
    },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 one, two;
      uniform float screened, cell;
      uniform vec2 slip, size, done;
      float dots(float density, float angle) {
        if (density < 0.04) return 0.0;
        vec2 p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * gl_FragCoord.xy / cell;
        return smoothstep(-0.7 / cell, 0.7 / cell, sqrt(density) * 0.74 - length(fract(p) - 0.5));
      }
      void main() {
        vec2 at = gl_FragCoord.xy / size;
        float a = dots(texture2D(map, at).r, 0.26) * step(at.x, done.x);
        float b = dots(texture2D(map, at - slip / size).g, 1.31) * step(at.x, done.y);
        vec3 third = mix(one * two, one + two - one * two, screened);
        gl_FragColor = vec4(one * a * (1.0 - b) + two * b * (1.0 - a) + third * a * b, a + b - a * b);
      }`,
  });

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const paint = (next) => {
    for (const [uniform, name] of [["one", "color-accent"], ["two", "color-series-2"]]) {
      // Any CSS colour, as the bytes of the screen, and left so: inks mix as the page's do.
      Object.assign(pen, { fillStyle: next[name] }).fillRect(0, 0, 1, 1);
      const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
      print.uniforms[uniform].value.set(r / 255, g / 255, b / 255);
    }
    print.uniforms.screened.value = next["risograph-blend"] === "screen" ? 1 : 0;
  };
  paint(tokens);
  return { body, band, print, paint };
}

export function mount(container, tokens) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const gone = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: gone.signal, passive: true });
  let renderer, target, scene, flat, sheet, camera, planet, look;
  let [current, running, visible, frame, last, turn, speed, printed, held, from] = [tokens, true, true, 0, 0, 0.6, 0, 1, null, 0];
  const lean = [0, 0];
  // A time token in milliseconds: a build tool may write 1100ms as 1.1s.
  const milliseconds = (value) => parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000) || 1100;

  function draw() {
    if (!planet) return;
    const { slip, done } = look.print.uniforms;
    const ratio = renderer.getPixelRatio();
    slip.value.set((5 + lean[0] * 14) * ratio, (3 - lean[1] * 10) * ratio);
    done.value.set(Math.min(1, Math.max(0, printed * 1.8 - 0.8)), Math.min(1, printed * 1.8));
    planet.rotation.y = turn;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(sheet, flat);
  }

  function tick(now) {
    const step = Math.min(now - last, 50);
    last = now;
    [speed, turn] = [speed * Math.exp(-step / 400), turn + step * (0.00028 + speed)];
    if (printed < 1) printed = Math.min(1, printed + step / milliseconds(current["duration-scene"]));
    draw();
    frame = running && visible && !calm.matches ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (!planet || frame) return;
    if (calm.matches || !running || !visible) return draw();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const rest = () => (cancelAnimationFrame(frame), (frame = 0));

  function resize() {
    if (!planet) return;
    const [w, h] = [container.clientWidth, container.clientHeight];
    renderer.setSize(w, h, false);
    target.setSize(canvas.width, canvas.height);
    look.print.uniforms.size.value.set(canvas.width, canvas.height);
    look.print.uniforms.cell.value = (narrow() ? 4.5 : 5.5) * renderer.getPixelRatio();
    // The ring, at its widest, sits just inside the box.
    const half = 1.9 * Math.max(1, h / w);
    Object.assign(camera, { left: (-half * w) / h, right: (half * w) / h, top: half, bottom: -half });
    camera.updateProjectionMatrix();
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
    look = finish(THREE, current);
    target = new THREE.WebGLRenderTarget(1, 1);
    look.print.uniforms.map.value = target.texture;
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    camera.position.set(0, 0, 6);
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    sheet = new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), look.print));
    await painted();
    const { body, band } = shape(THREE);
    planet = new THREE.Group().add(new THREE.Mesh(body, look.body), new THREE.Mesh(band, look.band));
    const tilt = new THREE.Group().add(planet);
    tilt.rotation.set(0.38, 0, -0.32);
    scene.add(tilt);
    await renderer.compileAsync(scene, camera);
    await renderer.compileAsync(sheet, flat);
    if (gone.signal.aborted) return;
    container.append(canvas);
    container.dataset.live = "";
    resize();
    wake();
  }

  on(window, "pointermove", (event) => {
    if (calm.matches || !visible) return;
    if (held !== null) {
      speed = Math.max(-0.01, Math.min(0.01, (event.clientX - held) * 0.0004));
      held = event.clientX;
    }
    if (event.pointerType !== "mouse") return;
    [lean[0], lean[1]] = [event.clientX / window.innerWidth - 0.5, event.clientY / window.innerHeight - 0.5];
    if (!frame) draw();
  });
  on(container, "pointerdown", (event) => (from = held = event.clientX));
  for (const type of ["pointerup", "pointercancel"]) on(window, type, () => (held = null));
  on(container, "click", (event) => {
    if (event.detail && Math.abs(event.clientX - from) > 8) return; // the end of a drag is no press
    printed = calm.matches ? 1 : 0;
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
      for (const each of [scene, sheet]) each?.traverse((one) => one.geometry?.dispose());
      for (const one of [look?.body, look?.band, look?.print, target]) one?.dispose();
      renderer?.dispose();
      canvas.remove();
      delete container.dataset.live;
    },
  };
}
