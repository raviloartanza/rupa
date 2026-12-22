// The two materials of the scene: satin steel that can still be a chalk drawing, and
// cloth that hangs, trails, and ripples.
import { Color, DoubleSide, type IUniform, MeshStandardMaterial, ShaderMaterial, type Texture, Vector2, Vector3, Vector4 } from "three";

/**
 * The turn from drawing to metal, shared by everything made of steel. The front leaves
 * `from` in both directions; behind it the steel is lit, ahead of it it is ink.
 */
export type Turn = {
  from: IUniform<number>;
  front: IUniform<number>;
  ink: IUniform<Vector3>;
  paper: IUniform<Vector3>;
  glow: IUniform<Vector3>;
  travel: IUniform<number>;
};

export const turn = (): Turn => ({
  from: { value: 0 },
  front: { value: 1e6 },
  ink: { value: new Vector3() },
  paper: { value: new Vector3() },
  glow: { value: new Vector3() },
  travel: { value: 0 },
});

/** How much of the steel is there at a place across the canvas: 1 behind the front. */
const SHARED = /* glsl */ `
  uniform float uFrom;
  uniform float uFront;
  varying float vAt;
  varying float vSolid;
  varying float vAcross;
  varying float vAlong;
  varying float vFade;
  float realAt(float x) {
    return 1.0 - smoothstep(uFront - 60.0, uFront, abs(x - uFrom));
  }
`;

/**
 * Steel. A rail is a unit cylinder along x, scaled to its length; a hanger is the outline's
 * own geometry, thinned to a chalk line while it is a drawing. Each instance says in
 * `fade` how much of it is there, and a rail in `grow` how much of its length.
 */
export function steel(kind: "rail" | "hanger", shared: Turn) {
  const material = new MeshStandardMaterial({ metalness: 1, roughness: 0.35, color: new Color(0.62, 0.62, 0.63) });
  material.onBeforeCompile = (shader) => {
    const { from, front, ink, paper, glow, travel } = shared;
    Object.assign(shader.uniforms, { uFrom: from, uFront: front, uInk: ink, uPaper: paper, uGlow: glow, uTravel: travel });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        attribute float fade;
        ${kind === "hanger" ? "attribute vec3 off;" : "attribute float grow;"}
        ${SHARED}`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        vec4 placed = instanceMatrix * vec4(position, 1.0);
        vAt = placed.x / placed.w;
        vFade = fade;
        ${
          kind === "hanger"
            ? // A rod is thinned to a line while drawn; a clip, which has no thickness to lose, is marked.
              "vAcross = 0.0; vAlong = 0.0; vSolid = step(dot(off, off), 0.0001); transformed -= off * (1.0 - realAt(vAt)) * 0.48;"
            : "vAcross = position.y; vAlong = position.x + 0.5 - grow; vSolid = 0.0;"
        }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        uniform vec3 uInk;
        uniform vec3 uPaper;
        uniform vec3 uGlow;
        uniform float uTravel;
        ${SHARED}`)
      .replace(
        "#include <dithering_fragment>",
        /* glsl */ `#include <dithering_fragment>
        float grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
        if (grain > vFade || vAlong > 0.0) discard;
        float real = realAt(vAt);
        vec3 drawn = uInk;
        ${
          kind === "rail"
            ? /* glsl */ `
        // Bands of the room's light, which slide along the rail as the hooks do.
        float slide = vAt + uTravel * 0.55;
        float bands = pow(0.5 + 0.5 * sin(slide / 93.0), 7.0) + 0.7 * pow(0.5 + 0.5 * sin(slide / 41.0 + 2.1), 18.0);
        gl_FragColor.rgb *= 1.0 + (bands - 0.16) * 0.34 * smoothstep(-0.5, 0.9, vAcross);
        // Drawn, it is the two edges of the tube and a broken line of shine.
        float edge = step(0.74, abs(vAcross));
        float shine = step(abs(vAcross - 0.32), 0.1) * step(fract(vAt / 117.0), 0.6) * 0.4;
        float there = mix(max(edge, shine), 1.0, real);
        if (grain > there) discard;`
            : /* glsl */ `
        // Drawn, a clip is its outline on paper, and a line has the grain of chalk.
        if (vSolid > 0.5 && normal.z > 0.9) drawn = uPaper;
        if (vSolid < 0.5 && real < 0.3 && grain < 0.1) discard;`
        }
        gl_FragColor.rgb = mix(drawn, gl_FragColor.rgb, real);
        // The light runs ahead of the metal as it fills the drawing.
        float ahead = (abs(vAt - uFrom) - uFront + 34.0) / 30.0;
        gl_FragColor.rgb += uGlow * exp(-ahead * ahead);`,
      );
  };
  material.customProgramCacheKey = () => kind;
  return material;
}

const VERTEX = /* glsl */ `
  uniform vec2 uCloth;
  uniform float uPad, uBend, uSag, uFold, uFlutter, uTime, uSeed;
  uniform vec4 uRipple; // where, how old in seconds, how strong in pixels
  uniform vec3 uHeld;   // where a finger holds it, and how firmly
  varying vec2 vUv;
  varying vec2 vPlace;
  varying vec2 vWorld;
  varying float vShade;

  // One fan of creases below a clip: sharp and close under it, wide and soft further down.
  float fall(float aside, float v) {
    float spread = aside / (0.12 + 0.62 * v);
    return cos(spread * 3.6) * exp(-spread * spread * 0.55) * smoothstep(0.0, 0.14, v) * (1.0 - 0.55 * v);
  }

  // Where a point of the flat cloth goes: in the page's own directions, y down.
  vec3 shaped(vec2 p) {
    float w = uCloth.x;
    float v = clamp(p.y / uCloth.y, 0.0, 1.0);
    float u = p.x / w * 2.0 - 1.0;
    // It hangs from two clips: it dips between them, and its corners droop.
    float between = max(0.0, 1.0 - u * u / 0.27);
    float past = max(0.0, abs(u) - 0.52);
    // Mostly along the top edge, so that the still below stays true.
    float dip = uSag * (between + past * past * 5.0) * exp(-v * 5.0);
    float trail = v * v;
    vec2 near = (p - uHeld.xy) / (0.42 * w);
    float held = uHeld.z * exp(-dot(near, near));
    float x = p.x + uBend * trail * (1.0 - 0.85 * held);
    float y = p.y + dip - abs(uBend) * 0.22 * trail * v;
    // Folds fall from the two clips and spread as they go; the middle drapes a little.
    // No two panels crease alike.
    float left = fall(u + 0.52 + 0.09 * sin(uSeed), v) * (0.8 + 0.3 * sin(uSeed * 1.7));
    float right = fall(u - 0.52 + 0.09 * sin(uSeed * 2.3), v) * (0.8 + 0.3 * sin(uSeed * 3.1));
    float z = uFold * w * 0.01 * (left + right + 0.5 * sin(u * 4.2 + v * 1.3 + uSeed) * v);
    // A wave runs down it while it swings.
    z += uFlutter * sin(v * 8.0 - uTime * 12.0 + u * 2.4) * v * w * 0.035;
    z += held * w * 0.045;
    if (uRipple.w > 0.0) {
      float off = distance(p, uRipple.xy) - uRipple.z * 460.0;
      float wave = sin(off / 15.0) * exp(-off * off / 2200.0) * exp(-uRipple.z * 2.4) * uRipple.w;
      z += wave;
      x += wave * 0.18;
    }
    return vec3(x, y, z);
  }

  void main() {
    vUv = position.xy + 0.5;
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * (uCloth + 2.0 * uPad) - uPad;
    vPlace = p;
    vec3 here = shaped(p);
    vec3 right = shaped(p + vec2(3.0, 0.0)) - here;
    vec3 down = shaped(p + vec2(0.0, 3.0)) - here;
    vec3 normal = normalize(cross(vec3(down.x, -down.y, down.z), vec3(right.x, -right.y, right.z)));
    // Lit from the top left; flat cloth is its own colour exactly.
    vec3 light = normalize(vec3(-0.55, 0.6, 0.58));
    vShade = dot(normal, light) - light.z;
    vec4 world = modelMatrix * vec4(here.x, -here.y, here.z, 1.0);
    vWorld = world.xy / world.w;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uStill;
  uniform float uZoom, uOpacity, uLamp;
  uniform vec3 uLampColour;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying vec2 vWorld;
  varying float vShade;

  void main() {
    vec2 at = vec2(vUv.x, 1.0 - vUv.y);
    // Under a pointer the still comes a little nearer inside its frame.
    if (at.x > uStill.x && at.x < uStill.z && at.y > uStill.y && at.y < uStill.w) {
      vec2 centre = vec2(mix(uStill.x, uStill.z, 0.5), mix(uStill.y, uStill.w, 0.3));
      at = centre + (at - centre) / uZoom;
    }
    vec4 face = texture2D(uMap, vec2(at.x, 1.0 - at.y));
    if (face.a < 0.01) discard;
    face.rgb *= 1.0 + vShade * 0.6;
    // The light of the room falls on the cloth too, where the pointer holds it.
    float near = max(0.0, 1.0 - distance(vWorld, uPointer) / 440.0);
    face.rgb += uLampColour * (uLamp * near * near) * (1.0 - face.rgb * 0.5);
    gl_FragColor = vec4(face.rgb, face.a * uOpacity);
  }
`;

/** The flat shadow of ink, the cloth's own shape a little behind it. */
const SHADOW = /* glsl */ `
  uniform vec2 uCloth;
  uniform vec3 uInk;
  uniform float uOpacity;
  varying vec2 vPlace;

  void main() {
    if (vPlace.x < 0.0 || vPlace.y < 0.0 || vPlace.x > uCloth.x || vPlace.y > uCloth.y) discard;
    gl_FragColor = vec4(uInk, 0.1 * uOpacity);
  }
`;

export function clothUniforms(ink: IUniform<Vector3>, lamp: { colour: IUniform<Vector3>; strength: IUniform<number>; pointer: IUniform<Vector2> }) {
  return {
    uMap: { value: null as Texture | null },
    uCloth: { value: new Vector2(1, 1) },
    uPad: { value: 0 },
    uBend: { value: 0 },
    uSag: { value: 0 },
    uFold: { value: 0 },
    uFlutter: { value: 0 },
    uTime: { value: 0 },
    uSeed: { value: 0 },
    uRipple: { value: new Vector4() },
    uHeld: { value: new Vector3() },
    uStill: { value: new Vector4() },
    uZoom: { value: 1 },
    uOpacity: { value: 1 },
    uInk: ink,
    uLamp: lamp.strength,
    uLampColour: lamp.colour,
    uPointer: lamp.pointer,
  };
}

const base = { transparent: true, depthWrite: false, side: DoubleSide } as const;

export const clothMaterial = (uniforms: ReturnType<typeof clothUniforms>) =>
  new ShaderMaterial({ ...base, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT });

export const shadowMaterial = (uniforms: ReturnType<typeof clothUniforms>) =>
  new ShaderMaterial({ ...base, uniforms, vertexShader: VERTEX, fragmentShader: SHADOW });
