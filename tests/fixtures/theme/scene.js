// The scene: one solid knot with a fine grain, turning once in eight seconds, leaning
// towards the pointer, and riding higher when the hero asks for it. Its colours come from the
// tokens, and its one file has a stand-in made here.
import * as THREE from "three";

/** The files it loads, and what each is for. */
export const files = { "grain.webp": "the grain on the surface of the knot" };
/** Every custom property `mount` reads, by its name without the dashes. */
export const tokenNames = ["color-accent", "color-surface", "color-sunken", "fixture-glow"];

/** A turn takes this long, the length of the loop its preview is recorded over. */
const LOOP = 8;

const narrow = () => window.matchMedia("(max-width: 767px)").matches;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A CSS colour, in any notation a browser reads, as the library's colour. */
function colour(value) {
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  paint.fillStyle = value;
  paint.fillRect(0, 0, 1, 1);
  const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

/** A grain made in code, for when the file does not arrive. */
function standIn() {
  const side = 64;
  const data = new Uint8Array(side * side * 4);
  for (let i = 0; i < side * side; i++) {
    const value = 200 + ((i * 73 + ((i / side) | 0) * 151) % 56);
    data.set([value, value, value, 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, side, side);
  texture.needsUpdate = true;
  return texture;
}

/** What stands in the scene. */
export function stage(grain) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0, 0, 9);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(8, 2);
  grain.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshPhongMaterial({ map: grain, shininess: 60 });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.25, 0.46, narrow() ? 120 : 200, 24), material);
  scene.add(knot);
  return { scene, camera, knot, material };
}

/** Materials and lights, from the tokens. Returns what sets them again. */
export function light(parts) {
  const sky = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.position.set(-3, 4, 5);
  const rim = new THREE.PointLight();
  rim.position.set(3, -2, 2);
  parts.scene.add(sky, sun, rim);
  return (tokens) => {
    parts.material.color.copy(colour(tokens["color-accent"]));
    parts.material.specular.copy(colour(tokens["fixture-glow"]));
    sky.color.copy(colour(tokens["color-surface"]));
    sky.groundColor.copy(colour(tokens["color-sunken"]));
    sky.intensity = 1.4;
    sun.intensity = 1.8;
    rim.color.copy(colour(tokens["fixture-glow"]));
    rim.intensity = 24;
  };
}

/**
 * Starts the scene in `container`. `options.files` is the address of the folder that holds
 * its files. Returns { update, seek, start, stop, dispose, steps }: `steps` are what to
 * give up, in order, on a device that cannot hold its frame rate. Each is { take, undo }: it
 * is taken when the rate is low, and undone when the scene has run steadily since.
 */
export async function mount(container, tokens, options = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow() ? 1.5 : 2));
  const grain = await new THREE.TextureLoader().loadAsync(`${(options.files ?? "files").replace(/\/?$/, "/")}grain.webp`).catch(standIn);
  const parts = stage(grain);
  const relight = light(parts);
  relight(tokens);

  const aim = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  let level = 0;
  let time = 0;
  let frame = 0;
  let began;

  const draw = (seconds) => {
    const step = Math.min(0.1, Math.max(0, seconds - time));
    time = seconds;
    const near = calm() ? 1 : 1 - Math.exp(-step * 6);
    lean.x += (aim.x - lean.x) * near;
    lean.y += (aim.y - lean.y) * near;
    level += ((container.dataset.level === "high" ? 1 : 0) - level) * near;
    const turn = (seconds / LOOP) * Math.PI * 2;
    parts.knot.rotation.set(0.35 + lean.y * 0.4, turn + lean.x * 0.6, 0);
    parts.knot.position.y = -0.2 + level * 0.55 + Math.sin(turn * 2) * 0.08;
    renderer.render(parts.scene, parts.camera);
  };

  const full = renderer.getPixelRatio();
  const { tubularSegments, radialSegments } = parts.knot.geometry.parameters;
  const knot = (segments, round) => {
    parts.knot.geometry.dispose();
    parts.knot.geometry = new THREE.TorusKnotGeometry(1.25, 0.46, segments, round);
    draw(time);
  };
  const size = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    parts.camera.aspect = width / height;
    // A narrow stage shows the whole knot from further back.
    parts.camera.position.z = Math.max(9, 9 / parts.camera.aspect);
    parts.camera.updateProjectionMatrix();
    draw(time);
  };

  const listening = new AbortController();
  const signal = listening.signal;
  window.addEventListener(
    "pointermove",
    (event) => {
      const box = container.getBoundingClientRect();
      const inside = event.clientX >= 0 && event.clientX <= window.innerWidth;
      aim.x = inside ? Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1)) : 0;
      aim.y = inside ? Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1)) : 0;
    },
    { passive: true, signal },
  );
  document.documentElement.addEventListener("pointerleave", () => Object.assign(aim, { x: 0, y: 0 }), { signal });

  await renderer.compileAsync(parts.scene, parts.camera);
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.prepend(renderer.domElement);
  const watch = new ResizeObserver(size);
  watch.observe(container);
  size();

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    began = undefined;
  };
  const loop = (milliseconds) => {
    began ??= milliseconds - time * 1000;
    draw((milliseconds - began) / 1000);
    frame = requestAnimationFrame(loop);
  };

  return {
    update(next) {
      relight(next);
      draw(time);
    },
    seek(seconds) {
      stop();
      // Time may go back at the seam of a loop; the state then starts over from it.
      if (seconds < time) time = seconds;
      draw(seconds);
    },
    start() {
      if (frame) return;
      if (calm()) draw(time);
      else frame = requestAnimationFrame(loop);
    },
    stop,
    dispose() {
      stop();
      listening.abort();
      watch.disconnect();
      parts.knot.geometry.dispose();
      parts.material.dispose();
      grain.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
    steps: [
      {
        take: () => {
          renderer.setPixelRatio(1);
          size();
        },
        undo: () => {
          renderer.setPixelRatio(full);
          size();
        },
      },
      { take: () => knot(96, 12), undo: () => knot(tubularSegments, radialSegments) },
    ],
  };
}
