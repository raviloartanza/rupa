// What the canvas draws, with three.js: the mist and the light in it, the slabs, and their
// shadows. It holds no state of the gallery: it is told where everything stands, and draws
// it. Only the slabs are drawn pixel for pixel: the mist is soft, and is worked out small and
// laid large (shaders.ts), as a phone cannot work out each of its millions of pixels in time.

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  GLSL3,
  HalfFloatType,
  LinearSRGBColorSpace,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
  type IUniform,
  type Texture,
} from "three";
import type { Pose } from "./projection";
import type { Trial } from "./types";
import {
  FIELD_FRAGMENT,
  LAY_FRAGMENT,
  MIST_FRAGMENT,
  SAMPLE_FRAGMENT,
  SAMPLES,
  SCREEN_VERTEX,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
  SLAB_FRAGMENT,
  SLAB_VERTEX,
  SOURCES,
} from "./shaders";

/** A slab's thickness and the radius of its corners (DESIGN.md: 12 px, panels 12). */
export const THICKNESS = 12;
export const RADIUS = 12;

/** A colour as the three numbers a page would show. */
export type Rgb = readonly [number, number, number];

export type Lamp = { x: number; y: number; halfWidth: number; halfHeight: number; row: number; strength: number };

export type Scenery = {
  distance: number;
  focal: number;
  centre: number;
  ground: Rgb;
  accent: Rgb;
  accentShown: number;
  /** 0 in the dark room, 1 in the white studio. */
  light: number;
  shade: number;
  time: number;
  /** One place of the lattice, by which the mist is measured. */
  fog: { x: number; y: number };
  lamps: readonly Lamp[];
};

/** The box of a slab, drawn once for every slab of a size. Its face and its straight edges
    are cut finely enough for the spill of the slabs beside to be worked out at the corners
    (shaders.ts): half the length over which that light falls off. */
function slabGeometry(width: number, height: number, radius: number, thickness: number) {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const side: number[] = [];
  const index: number[] = [];
  const add = (x: number, y: number, z: number, nx: number, ny: number, nz: number, onSide: number) => {
    position.push(x, y, z);
    normal.push(nx, ny, nz);
    uv.push(x / width + 0.5, y / height + 0.5);
    side.push(onSide);
    return side.length - 1;
  };
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d);

  const w = width / 2;
  const h = height / 2;
  const step = Math.min(width, height) * 0.085;
  const [across, down] = [Math.ceil(width / step), Math.ceil(height / step)];
  for (let row = 0; row <= down; row++) {
    for (let column = 0; column <= across; column++) add(-w + (width * column) / across, -h + (height * row) / down, 0, 0, 0, 1, 0);
  }
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const first = row * (across + 1) + column;
      quad(first, first + 1, first + across + 2, first + across + 1);
    }
  }

  // Around the rounded outline, anticlockwise: each point with the way it faces.
  const outline: { x: number; y: number; nx: number; ny: number }[] = [];
  const corners = [
    [w - radius, h - radius, 0],
    [-w + radius, h - radius, 1],
    [-w + radius, -h + radius, 2],
    [w - radius, -h + radius, 3],
  ];
  for (const [cx, cy, quarter] of corners) {
    for (let turn = 0; turn <= 6; turn++) {
      const angle = (quarter + turn / 6) * (Math.PI / 2);
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      outline.push({ x: cx + nx * radius, y: cy + ny * radius, nx, ny });
    }
  }
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length];
    const parts = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / step));
    const along = (part: number) => {
      // Only a straight run is cut in parts, and it faces one way throughout.
      const { nx, ny } = part < parts ? from : to;
      return { x: from.x + ((to.x - from.x) * part) / parts, y: from.y + ((to.y - from.y) * part) / parts, nx, ny };
    };
    for (let part = 0; part < parts; part++) {
      const [near, far] = [along(part), along(part + 1)];
      quad(
        add(near.x, near.y, 0, near.nx, near.ny, 0, 1),
        add(near.x, near.y, -thickness, near.nx, near.ny, 0, 1),
        add(far.x, far.y, -thickness, far.nx, far.ny, 0, 1),
        add(far.x, far.y, 0, far.nx, far.ny, 0, 1),
      );
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setAttribute("aSide", new BufferAttribute(new Float32Array(side), 1));
  geometry.setIndex(index);
  return geometry;
}

export type Slab = ReturnType<ReturnType<typeof createRoom>["slab"]>;

/**
 * @param rows how many previews there are: each has a row of the atlas of colours.
 */
export function createRoom(canvas: HTMLCanvasElement, rows: number) {
  // A dense screen hides a jagged edge by itself, and smoothing costs it four times the memory.
  const antialias = window.devicePixelRatio < 1.75;
  const renderer = new WebGLRenderer({ canvas, antialias, powerPreference: "high-performance", stencil: false });
  // Asking after each program's errors halts the page until it is built.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  // Every value here is already what a page shows.
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.autoClear = false;
  renderer.info.autoReset = false;

  const camera = new PerspectiveCamera(30, 1, 10, 40000);
  const screen = new OrthographicCamera();
  const size = new Vector2(1, 1);

  // What is dithered only as it is laid keeps its finer steps until then, where the browser
  // can draw into numbers that fine.
  const fineType = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float") ? HalfFloatType : UnsignedByteType;
  const target = (fine = false) => new WebGLRenderTarget(1, 1, { depthBuffer: false, type: fine ? fineType : UnsignedByteType });
  const field = target();
  const atlas = target();
  atlas.setSize(SAMPLES.x, SAMPLES.y * rows);
  /** The mist, at a quarter of the window's size in CSS pixels. */
  const mist = target(true);

  // Uniforms every slab reads alike.
  const shared = {
    uAtlas: { value: atlas.texture },
    uRows: { value: rows },
    uGround: { value: new Vector3() },
    uLight: { value: 0 },
    uFog: { value: new Vector2(1, 1) },
    uTime: { value: 0 },
  } satisfies Record<string, IUniform>;

  const room = {
    uField: { value: field.texture },
    uGround: shared.uGround,
    uLight: shared.uLight,
    uAccent: { value: new Vector3() },
    uAccentShown: { value: 0 },
  } satisfies Record<string, IUniform>;

  const fullScreen = new PlaneGeometry(2, 2);
  const pass = (fragmentShader: string, uniforms: Record<string, IUniform>, transparent = false) => {
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: SCREEN_VERTEX,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
      transparent,
    });
    const mesh = new Mesh(fullScreen, material);
    mesh.frustumCulled = false;
    const scene = new Scene();
    scene.add(mesh);
    return { scene, material };
  };

  const rects = Array.from({ length: SOURCES }, () => new Vector4());
  const lamps = Array.from({ length: SOURCES }, () => new Vector2());
  const count = { value: 0 };
  const fieldPass = pass(FIELD_FRAGMENT, {
    uAtlas: shared.uAtlas,
    uRows: shared.uRows,
    uSize: { value: size },
    uRects: { value: rects },
    uLamps: { value: lamps },
    uCount: count,
  });
  const mistPass = pass(MIST_FRAGMENT, { ...room, uShade: { value: 1 } });
  const layPass = pass(LAY_FRAGMENT, { uMap: { value: mist.texture } });
  const sampleUniforms = { uMap: { value: null as Texture | null }, uCrop: { value: new Vector4(1, 1, 0, 0) } };
  const samplePass = pass(SAMPLE_FRAGMENT, sampleUniforms);
  /** What is drawn over a whole picture, without a camera. */
  const screens = [fieldPass, mistPass, layPass, samplePass];

  const slabs = new Scene();

  let box: BufferGeometry = new BufferGeometry();
  let plate: PlaneGeometry = new PlaneGeometry();
  const half = new Vector2();
  const shadowStrength = { value: 0 };
  const all: { mesh: Mesh; shadow: Mesh }[] = [];

  function makeSlab() {
    const uniforms = {
      ...shared,
      uMap: { value: null as Texture | null },
      uHasMap: { value: 0 },
      uCrop: { value: new Vector4(1, 1, 0, 0) },
      uHalf: { value: half },
      uRadius: { value: RADIUS },
      uShown: { value: 1 },
      uOpacity: { value: 1 },
      uAnswer: { value: 0 },
      uFlat: { value: 0 },
      uNear: { value: Array.from({ length: 6 }, () => new Vector4()) },
      uSheen: { value: -1 },
      uMiddle: { value: 0 },
    };
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: SLAB_VERTEX,
      fragmentShader: SLAB_FRAGMENT,
      uniforms,
      transparent: true,
    });
    const mesh = new Mesh(box, material);
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    const shade = { uHalf: uniforms.uHalf, uStrength: { value: 0 } };
    const shadow = new Mesh(
      plate,
      new ShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: SHADOW_VERTEX,
        fragmentShader: SHADOW_FRAGMENT,
        uniforms: shade,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.frustumCulled = false;
    slabs.add(mesh, shadow);
    const made = {
      mesh,
      shadow,
      uniforms,
      shade,
      /** `depth` flattens the thickness: 0 a picture, 1 the slab. */
      place(pose: Pose, strength: number, depth = 1) {
        const scale = pose.scale ?? 1;
        mesh.position.set(pose.x, pose.y, pose.z);
        mesh.rotation.set(pose.rx, pose.ry, 0);
        mesh.scale.set(scale, scale, Math.max(0.001, depth * scale));
        shadow.scale.set(scale, scale, 1);
        shadow.position.set(pose.x, pose.y, pose.z - THICKNESS - 2);
        shadow.rotation.copy(mesh.rotation);
        shade.uStrength.value = strength * shadowStrength.value;
      },
      show(visible: boolean) {
        mesh.visible = visible;
        shadow.visible = visible;
      },
    };
    all.push(made);
    return made;
  }

  const clearColour = new Color();
  const clearTo = (ground: Rgb) => renderer.setClearColor(clearColour.setRGB(ground[0], ground[1], ground[2]), 1);
  let ratio = 1;

  return {
    slab: makeSlab,
    /** The size of every slab, in pixels. */
    setSlabSize(width: number, height: number) {
      half.set(width / 2, height / 2);
      box.dispose();
      plate.dispose();
      box = slabGeometry(width, height, RADIUS, THICKNESS);
      plate = new PlaneGeometry(width + 180, height + 200);
      for (const { mesh, shadow } of all) {
        mesh.geometry = box;
        shadow.geometry = plate;
      }
    },
    resize(width: number, height: number, pixelRatio: number, fieldShrink: number, centre: number) {
      ratio = pixelRatio;
      size.set(width, height);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // The camera looks straight ahead, at a point that need not be the window's middle.
      camera.setViewOffset(width, height, 0, height / 2 - centre, width, height);
      camera.updateProjectionMatrix();
      field.setSize(Math.ceil(width / fieldShrink), Math.ceil(height / fieldShrink));
      mist.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
    },
    /** Reads a preview's picture down to its few points of colour, into its row. */
    sample(row: number, texture: Texture, crop: Vector4) {
      sampleUniforms.uMap.value = texture;
      sampleUniforms.uCrop.value.copy(crop);
      atlas.viewport.set(0, row * SAMPLES.y, SAMPLES.x, SAMPLES.y);
      atlas.scissor.copy(atlas.viewport);
      atlas.scissorTest = true;
      renderer.setRenderTarget(atlas);
      renderer.render(samplePass.scene, screen);
    },
    /** Builds every program before the first frame, beside the page where the browser can. */
    async compile() {
      await Promise.all([
        renderer.compileAsync(slabs, camera),
        ...screens.map(({ scene }) => renderer.compileAsync(scene, screen)),
      ]);
    },
    /** @param trial parts the measuring page leaves out; a visitor's canvas has none. */
    draw(scenery: Scenery, trial?: Trial) {
      const { distance, ground, accent, light } = scenery;
      renderer.info.reset();
      camera.position.set(0, 0, distance);
      camera.updateMatrixWorld();
      shared.uGround.value.set(ground[0], ground[1], ground[2]);
      shared.uLight.value = light;
      shared.uTime.value = scenery.time;
      shared.uFog.value.set(scenery.fog.x, scenery.fog.y);
      room.uAccent.value.set(accent[0], accent[1], accent[2]);
      room.uAccentShown.value = scenery.accentShown;
      shadowStrength.value = light;

      count.value = Math.min(scenery.lamps.length, SOURCES);
      for (let i = 0; i < count.value; i++) {
        const lamp = scenery.lamps[i];
        rects[i].set(lamp.x, lamp.y, lamp.halfWidth, lamp.halfHeight);
        lamps[i].set(lamp.row, lamp.strength);
      }
      if (trial?.light !== false) {
        renderer.setRenderTarget(field);
        renderer.render(fieldPass.scene, screen);
      }

      for (const { shadow } of all) (shadow.material as ShaderMaterial).visible = light > 0.01;

      // The soft part, small.
      const misty = trial?.mist !== false;
      if (misty) {
        mistPass.material.uniforms.uShade.value = scenery.shade;
        renderer.setRenderTarget(mist);
        renderer.render(mistPass.scene, screen);
      }

      renderer.setRenderTarget(null);
      clearTo(ground);
      renderer.clear(true, true, false);
      if (misty) renderer.render(layPass.scene, screen);
      renderer.render(slabs, camera);
    },
    report() {
      const bytes = (t: WebGLRenderTarget) => t.width * t.height * 4;
      return {
        // The window's own buffers: colour and depth, four samples of each where smoothed.
        frame: Math.round(size.x * ratio * size.y * ratio * (antialias ? 36 : 8)),
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        // The mist holds 8 bytes a pixel where it is fine.
        targets: Math.round(bytes(field) + bytes(atlas) + bytes(mist) * (fineType === HalfFloatType ? 2 : 1)),
        ratio,
      };
    },
    dispose() {
      for (const { mesh, shadow } of all) {
        (mesh.material as ShaderMaterial).dispose();
        (shadow.material as ShaderMaterial).dispose();
      }
      for (const { material } of screens) material.dispose();
      box.dispose();
      plate.dispose();
      fullScreen.dispose();
      field.dispose();
      atlas.dispose();
      mist.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
