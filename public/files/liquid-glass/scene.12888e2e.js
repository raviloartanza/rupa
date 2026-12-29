// A living liquid, and glass over it, in WebGL 2 with no library. The canvas lies behind the page's
// text. Every element with `data-glass` is a pane: the shader draws glass where that element stands
// and bends the liquid under it. Panes that give `data-glass` one name run together like drops
// (`data-melt`: how many px apart they still hold a neck; `data-grow`, 0 to 1: drawn smaller while it
// forms). In a pane, `data-veil` marks where words stand: dense there, clear elsewhere ("words" takes
// the text's own box). Where the page has `data-basin` elements, the liquid is seen in those openings
// alone, on the ground; "soft" ends softly, at its foot and, below the page's top, at its head.
//
// The canvas is the window and half as much again, stands in the page like any block, and is moved in
// the frame it is drawn: it scrolls with the text on the browser's own thread, so a pane never slips
// from its element. The liquid's height and slope are worked out small, its colour and wet light at
// the screen's own resolution. Its container says what it does: data-playing ("false" rests it),
// data-tempo (beats a minute), data-form ("scale warp twist seed", a change turns it over),
// data-tones ("0 1 2": which colours lead, follow, light), data-level (0 to 1 of light). The scene
// writes data-lit on it once its light has risen.

export const files = {};
export const tokenNames = ["color-ground", "color-ink", "liquid-glass-deep", "liquid-glass-flame", "liquid-glass-bloom", "liquid-glass-cold"];

const MOST_SHAPES = 8, MOST_VEILS = 8; // the shaders' own bounds
/** Which way each of the three layers of the warp drifts. */
const FLOWS = [[0.062, 0.034], [-0.041, 0.055], [0.047, -0.071]];
/** CSS px to one fold of the liquid: finer on a phone, to hold as many. */
const FOLD = { wide: 610, narrow: 400 }; const narrow = () => window.matchMedia("(max-width: 767px)").matches; const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The height the canvas is sized by: the tallest window seen at this width, so that a phone's
    browser bar, which comes and goes, never resizes it. */
export function steady(held, now) { return !held || now.width !== held.width || now.height > held.height || now.height < held.height * 0.75 ? { width: now.width, height: now.height } : held; }

const FULL = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
const QUAD = `#version 300 es
uniform vec4 uQuad; uniform vec2 uSize;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = (uQuad.xy + c * uQuad.zw) / uSize; gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;

const HEAD = `precision highp float; precision highp int; precision highp sampler2D;`;

// What turns the liquid over: a ragged front that rises through the window, rolling what it passes.
const FRONT = `
uniform float uTurn;
float front(vec2 uv, float rag) { return uTurn <= 0.0 ? 0.0 : smoothstep(-0.22, 0.22, uTurn * 1.9 - 0.45 - (1.0 - uv.y) + rag * 0.55); }`;

// The liquid's shape: noise warped by noise twice, in few octaves, which folds it like something
// thick rather than like smoke.
const FIELD = `#version 300 es
${HEAD} uniform vec2 uRes, uOrigin, uSize, uDrift[3]; uniform vec4 uForm, uNext; uniform vec4 uStir[6]; uniform int uOctaves; uniform float uMid, uFold; out vec4 o;
${FRONT}
vec2 grad(ivec2 i) {
  uvec2 v = uvec2(i) * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return vec2(v & 65535u) / 32767.5 - 1.0;
}
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(dot(grad(i), f), dot(grad(i + ivec2(1, 0)), f - vec2(1, 0)), u.x),
    mix(dot(grad(i + ivec2(0, 1)), f - vec2(0, 1)), dot(grad(i + ivec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.62, s = 0.0;
  for (int k = 0; k < uOctaves; k++) { s += a * noise(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p; a *= 0.42; }
  return s;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1.0 - uv.y; vec2 px = uOrigin + uv * uSize;
  for (int k = 0; k < 6; k++) { vec2 d = px - uStir[k].xy; float f = exp(-dot(d, d) / 24000.0); px -= (uStir[k].zw + vec2(-uStir[k].w, uStir[k].z) * dot(normalize(d + 0.001), vec2(1.0)) * 0.6) * f; }
  float w = front(uv, fbm(px / 260.0 + uDrift[0])); vec4 form = mix(uForm, uNext, w); vec2 p = px / uFold * form.x + form.w * vec2(7.3, 3.1);
  vec2 roll = p - (uOrigin + uSize * 0.5) / uFold * form.x - form.w * vec2(7.3, 3.1); float a = form.z * exp(-dot(roll, roll) * 1.4) + 4.0 * w * (1.0 - w) * 1.9;
  p += mat2(cos(a), sin(a), -sin(a), cos(a)) * roll - roll; vec2 q = vec2(fbm(p + uDrift[0]), fbm(p + vec2(5.2, 1.3) + uDrift[1]));
  vec2 r = vec2(fbm(p + form.y * q + vec2(1.7, 9.2) + uDrift[2]), fbm(p + form.y * q + vec2(8.3, 2.8) - uDrift[0])); float h = fbm(p + form.y * r); o = vec4(vec3(h, r.x, q.y) * 0.62 + uMid, 1.0);
}`;

// Its slope, from the shape around each point, as small as the shape and divided by 32.
const SLOPE = `#version 300 es
${HEAD} uniform sampler2D uField; uniform vec2 uRes; uniform float uPer, uMid; out vec4 o;
void main() {
  vec2 step = 1.0 / uRes, at = clamp(gl_FragCoord.xy * step, step * 1.6, 1.0 - step * 1.6); float hx = texture(uField, at + vec2(step.x, 0.0)).r - texture(uField, at - vec2(step.x, 0.0)).r;
  float hy = texture(uField, at - vec2(0.0, step.y)).r - texture(uField, at + vec2(0.0, step.y)).r; o = vec4(vec2(hx, hy) * uPer * 3.7 + uMid, uMid, 1.0);
}`;

// Read by four taps that weigh like a cubic, so that enlarged a small picture shows no steps.
const SMOOTH = `
vec4 smoothly(sampler2D map, vec2 uv) {
  vec2 size = vec2(textureSize(map, 0)), at = uv * size - 0.5, i = floor(at), f = at - i; vec2 one = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, two = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, four = f * f * f / 6.0;
  vec2 low = one + two, high = 1.0 - low, a = (i - 0.5 + two / low) / size, b = (i + 1.5 + four / high) / size;
  return low.y * (low.x * textureLod(map, a, 0.0) + high.x * textureLod(map, vec2(b.x, a.y), 0.0))
    + high.y * (low.x * textureLod(map, vec2(a.x, b.y), 0.0) + high.x * textureLod(map, b, 0.0));
}`;

// The liquid's light: colour that lies in ribbons, a gloss and reflections with clean edges on every
// fold, threads along their lips, and dark where it is deep. Answers in linear light.
const LIGHT = `
uniform sampler2D uField, uSlope; uniform vec2 uSize, uFocus, uLight; uniform vec3 uGround, uDeep, uTone[3], uNextTone[3], uInk; uniform float uLevel, uBeat, uMid, uTall;
${FRONT}
vec3 neutral(vec3 c) {
  float x = min(c.r, min(c.g, c.b)); c -= x < 0.08 ? x - 6.25 * x * x : 0.04; float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
  float top = 1.0 - 0.0576 / (peak - 0.52); c *= top / peak; return mix(c, vec3(top), 1.0 - 1.0 / (0.15 * (peak - top) + 1.0));
}
// How wide one pixel of the screen is, in the measure of v.
float fine(float v) {
#ifdef KEEN
  return fwidth(v) * 0.75;
#else
  return 0.004;
#endif
}
float band(float v, float lo, float hi) { float k = fine(v); return smoothstep(lo - k, hi + k, v); }
// A thread as thin as a pixel or two, however the shape around it runs, and its halo.
float thread(float v) { float k = max(fine(v) * 3.0, 0.006); return exp(-v * v / (k * k)) + 0.28 * exp(-v * v * 700.0); }
vec3 liquid(vec2 top, vec3 f, vec2 g) {
  vec2 px = top * uSize; float w = front(top, f.b * 0.7); vec3 lead = mix(uTone[0], uNextTone[0], w), follow = mix(uTone[1], uNextTone[1], w), lit = mix(uTone[2], uNextTone[2], w);
  float h = f.r * 1.62, s = f.g * 1.62, t = f.b * 1.62; vec3 N = normalize(vec3(-g * 32.0, 1.0)); vec3 L = normalize(vec3((uLight - px) / 700.0, 0.62)), H = normalize(L + vec3(0.0, 0.0, 1.0));
  // Ribbons: each colour lies between two levels of the warp, with one crisp side.
  float u = s + h * 0.55, a = band(u, 0.0, 0.07) * (1.0 - smoothstep(0.2, 0.56, u)); float v = t - h * 0.5, b = band(v, 0.02, 0.07) * (1.0 - smoothstep(0.1, 0.42, v));
  float m = h + t * 0.35, c = band(m, 0.15, 0.19) * (1.0 - band(m, 0.28, 0.33)); vec3 col = mix(uGround, uDeep, smoothstep(-0.3, 0.28, h + s * 0.4));
  col = mix(col, lead, a); col = mix(col, follow, b * 0.94); col = mix(col, lit, c * 0.55); float depth = smoothstep(-0.3, 0.2, h + s * 0.22);
  col *= mix(0.16, 1.0, depth * depth * (3.0 - 2.0 * depth)) * (0.52 + 0.6 * max(dot(N, L), 0.0));
  // Wet: two soft lamps with clean edges in it, a narrow gloss where it turns to the light, and a
  // thread of light along the lips of its folds.
  vec3 R = reflect(vec3(0.0, 0.0, -1.0), N); float lamp = band(dot(R, normalize(vec3(L.xy * 1.5, 0.62))), 0.885, 0.925);
  float back = band(dot(R, normalize(vec3(-L.xy * 1.2 + vec2(0.3, -0.2), 0.55))), 0.92, 0.965); float gloss = pow(max(dot(N, H), 0.0), 220.0) * 1.5;
  col += mix(uInk, lit, 0.5) * (lamp * 0.34 + gloss) * (0.15 + 0.85 * depth); col += follow * back * 0.75 * depth;
  col += mix(lit, uInk, 0.3) * thread(h - 0.2 + t * 0.12) * (0.2 + 0.8 * max(dot(N, L), 0.0)) * smoothstep(-0.05, 0.35, s); col += mix(follow, uInk, 0.45) * thread(h + 0.02 - s * 0.16) * 0.34 * depth * smoothstep(0.0, 0.3, t);
  // Light inside it: where a ribbon is thin it glows through.
  col += lead * exp(-pow((u - 0.13) * 11.0, 2.0)) * 0.42 * depth;
  // The light comes from under what the page is about, and the edges fall into the dusk.
  vec2 away = (px - uFocus) / vec2(uSize.x * 0.46 + 140.0, uTall); float glow = exp(-dot(away, away) * 0.9); col *= (0.46 + 0.9 * glow) * (1.0 + uBeat * 0.16 * glow); return neutral(mix(uGround, col, uLevel));
}`;

// The liquid small: what thick glass reads softly, from its smaller copies.
const SHADE = `#version 300 es
${HEAD} uniform vec2 uRes; out vec4 o;
${LIGHT}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; o = vec4(pow(liquid(vec2(uv.x, 1.0 - uv.y), texture(uField, uv).rgb - uMid, texture(uSlope, uv).rg - uMid), vec3(1.0 / 2.2)), 1.0);
}`;

const DITHER = `(fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0`;
const BOX = `
float box(vec2 p, vec4 b, float r) {
  vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}`;

// The liquid on the page, in one opening: sharp where the window is, and read from its small copy
// in the margin that only a scroll brings into sight. It ends softly where the canvas does.
const PRESENT = `#version 300 es
#define KEEN
${HEAD} uniform sampler2D uLiquid; uniform vec2 uRes, uWindow, uEnds; uniform float uHigh, uRatio, uRound; uniform vec2 uSoft; uniform vec4 uHole; out vec4 o;
${LIGHT}${SMOOTH}${BOX}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uRatio; float a = clamp(0.5 - box(p, uHole, uRound) * uRatio, 0.0, 1.0); if (uSoft.x > 0.0) a *= smoothstep(0.0, uSoft.x, p.y - uHole.y + uHole.w); if (uSoft.y > 0.0) a *= smoothstep(0.0, uSoft.y, uHole.y + uHole.w - p.y);
  a *= smoothstep(uEnds.x, uEnds.x + 90.0, p.y) * smoothstep(uEnds.y, uEnds.y - 90.0, p.y); if (a <= 0.0) discard; vec2 uv = gl_FragCoord.xy / uRes; vec3 col = textureLod(uLiquid, uv, 0.0).rgb;
  if (p.y > uWindow.x && p.y < uWindow.y) col = pow(liquid(vec2(uv.x, 1.0 - uv.y), smoothly(uField, uv).rgb - uMid, smoothly(uSlope, uv).rg - uMid), vec3(1.0 / 2.2)); o = vec4((col + ${DITHER}) * a, a);
}`;

// One pane, or several that run together: a true lens at the rim, denser the larger it is and where
// words stand, a fine edge lit from where the pointer is, and its own shadow under it. It bends a
// copy of what was drawn under it (uSeen), and where it is thick reads the small liquid, softly.
const GLASS = `#version 300 es
${HEAD} uniform sampler2D uLiquid, uSeen; uniform float uHigh, uRatio, uMelt, uAlpha, uSwell, uFlat, uMain, uSplit; uniform int uCount, uVeils;
uniform vec4 uBox[8], uVeil[8], uTouch; uniform float uRound[8], uVeilOn[8]; uniform vec3 uLamp, uDeep, uInk; uniform vec2 uSize; out vec4 o;
${BOX}
float field(vec2 p, out float size, out vec2 centre) {
  float d = 1e5; size = 0.0; centre = p;
  for (int i = 0; i < uCount; i++) {
    float di = box(p, uBox[i], uRound[i]); float h = clamp(0.5 + 0.5 * (di - d) / uMelt, 0.0, 1.0); d = mix(di, d, h) - uMelt * h * (1.0 - h); size = mix(min(uBox[i].z, uBox[i].w), size, h); centre = mix(uBox[i].xy, centre, h);
  }
  return d - uSwell;
}
vec2 spot(vec2 p) { return vec2(p.x / uSize.x, 1.0 - p.y / uSize.y); }
vec3 seen(vec2 p) { return pow(texture(uSeen, vec2(p.x * uRatio, uHigh - p.y * uRatio) / vec2(textureSize(uSeen, 0))).rgb, vec3(2.2)); }
// What lies behind: as sharp as the screen where the glass is clear, softer from the small copies of
// the liquid where it is thick.
vec3 under(vec2 p, float lod) {
  vec2 uv = spot(p); vec3 sharp = lod < 0.8 ? seen(p) : vec3(0.0), soft = vec3(0.0);
  if (lod > 0.2) {
    vec2 t = exp2(lod) * 2.2 / uSize; soft = pow(0.25 * (textureLod(uLiquid, uv + t * vec2(0.9, 0.35), lod).rgb + textureLod(uLiquid, uv - t * vec2(0.9, 0.35), lod).rgb
      + textureLod(uLiquid, uv + t * vec2(-0.35, 0.9), lod).rgb + textureLod(uLiquid, uv - t * vec2(-0.35, 0.9), lod).rgb), vec3(2.2));
  }
  return lod <= 0.2 ? sharp : lod >= 0.8 ? soft : mix(sharp, soft, smoothstep(0.2, 0.8, lod));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uRatio; float size; vec2 centre; float d = field(p, size, centre); float aa = clamp(0.5 - d * uRatio, 0.0, 1.0);
  vec2 n = normalize(vec2(dFdx(d), -dFdy(d)) + 1e-6); float shade = 0.0;
  if (aa < 1.0) {
    float s; vec2 c; float drop = min(size, 80.0), below = field(p - vec2(0.0, 6.0 + drop * 0.12), s, c); shade = 0.5 * (1.0 - smoothstep(-14.0, 16.0 + drop * 0.42, below));
    if (aa <= 0.0) { o = vec4(0.0, 0.0, 0.0, shade * uAlpha); return; }
  }
  // How densely a pane holds what is read is that of the largest shape it is one with.
  float thick = clamp((max(size, uMain) - 24.0) / 150.0, 0.0, 1.0); float bevel = min(mix(22.0, 42.0, thick), size * 0.92); float x = clamp(-d / bevel, 0.0, 1.0); float bend = pow(1.0 - x, 2.4) * (1.0 - uFlat);
  // Words make the glass dense where they stand, and it passes softly into the clear around them.
  float veil = uVeils == 0 ? 1.0 : 0.0; for (int i = 0; i < uVeils; i++) veil = max(veil, uVeilOn[i] * (1.0 - smoothstep(0.0, 80.0, box(p, uVeil[i], 32.0) - 4.0))); veil *= smoothstep(0.0, 0.45, x);
  // The rim gathers what stands around the pane and turns it over; the middle only draws it nearer.
  vec2 off = n * bend * bevel * 2.3 - (p - centre) * 0.085 * (1.0 - uFlat); float lod = mix(0.0, 0.15 + 0.75 * thick, smoothstep(0.2, 0.9, x)) + veil * (0.35 + 0.6 * thick) + uFlat * 1.6; vec3 col = under(p + off, lod);
  if (uSplit > 0.0 && bend > 0.04) { col.r = mix(col.r, seen(p + off + n * bend * bevel * 0.11).r, 0.6); col.b = mix(col.b, seen(p + off - n * bend * bevel * 0.11).b, 0.6); }
  float light = dot(uInk, vec3(0.2126, 0.7152, 0.0722)); col *= 1.0 + 0.5 * smoothstep(0.25, 0.95, bend);
  if (light > 0.4) {
    // The glass absorbs: what passes is multiplied by the palette's deep, so that light falls and
    // colour stays; under words no brighter than the softer ink needs for 4.5 to 1.
    vec3 tint = uDeep / max(max(uDeep.r, uDeep.g), max(uDeep.b, 1e-4)); col *= mix(vec3(1.0), mix(vec3(1.0), tint, 0.5), max(veil, 0.45 * smoothstep(0.1, 0.8, x) * thick));
    float here = dot(col, vec3(0.2126, 0.7152, 0.0722)), most = mix(0.4, 0.078, veil), knee = most * 0.6;
    if (here > knee) { float kept = knee + (most - knee) * (1.0 - exp(-(here - knee) / (most - knee))); col *= kept / here; here = kept; }
    col = max(mix(vec3(here), col, 1.0 + 0.3 * veil), 0.0);
  } else { float least = mix(0.45, 0.62, thick); col = mix(col, col * (1.0 - least) + least, veil); }
  vec2 to = normalize(uLamp.xy - p); float facing = dot(n, to); vec3 white = mix(vec3(1.0), clamp(pow(textureLod(uLiquid, spot(p + n * 26.0), 2.0).rgb, vec3(2.2)) * 3.0, 0.0, 1.0), 0.3);
  float line = 1.0 - smoothstep(0.35, 1.7, abs(d + 1.25)); col += white * line * (0.1 + 1.0 * pow(max(facing, 0.0), 2.4) + 0.66 * pow(max(-facing, 0.0), 3.0));
  col += white * pow(max(facing, 0.0), 3.0) * pow(1.0 - x, 3.0) * 0.14; vec3 N = normalize(vec3(n * pow(1.0 - x, 1.6) * 2.6, 1.0)); vec3 H = normalize(normalize(vec3(uLamp.xy - p, uLamp.z)) + vec3(0.0, 0.0, 1.0));
  col += vec3(pow(max(dot(N, H), 0.0), 120.0)) * 0.7 * smoothstep(0.02, 0.1, x) * (1.0 - smoothstep(0.26, 0.5, x)) * smoothstep(34.0, 90.0, size) * pow(max(facing, 0.0), 14.0); vec2 touch = p - uTouch.xy;
  col += white * uTouch.z * (0.024 - 0.019 * veil) * exp(-dot(touch, touch) / (uTouch.w * uTouch.w)); col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + ${DITHER}; float a = aa + shade * (1.0 - aa); o = vec4(col * aa, a) * uAlpha;
}`;

/** A CSS colour, in any notation a browser reads, as linear light. */
function colour(value) {
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); paint.fillStyle = value; paint.fillRect(0, 0, 1, 1);
  const data = paint.getImageData(0, 0, 1, 1).data; return [data[0], data[1], data[2]].map((byte) => Math.pow(byte / 255, 2.2));
}

/** What stands in the scene: its programs, and the small pictures of the liquid. */
export function stage(gl) {
  const shader = (type, source) => { const made = gl.createShader(type); gl.shaderSource(made, source); gl.compileShader(made); return made; };
  const program = (vertex, fragment) => {
    const made = gl.createProgram(); for (const part of [shader(gl.VERTEX_SHADER, vertex), shader(gl.FRAGMENT_SHADER, fragment)]) gl.attachShader(made, part); gl.linkProgram(made); return { made, at: {} };
  };
  /** A texture that can be drawn into. */
  const picture = (format, type, mipped) => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    const size = (width, height) => {
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, format, width, height, 0, gl.RGBA, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); made.width = width; made.height = height;
    };
    const made = { texture, frame, size, width: 1, height: 1 }; return made;
  };
  // Heights are kept about zero, where a half float is finest: about a half, their slopes are grain.
  const fine = Boolean(gl.getExtension("EXT_color_buffer_float")); const small = () => (fine ? picture(gl.RGBA16F, gl.HALF_FLOAT, false) : picture(gl.RGB10_A2, gl.UNSIGNED_INT_2_10_10_10_REV, false));
  return {
    mid: fine ? 0 : 0.5,
    field: program(FULL, FIELD), slope: program(FULL, SLOPE),
    shade: program(FULL, SHADE),
    present: program(QUAD, PRESENT), glass: program(QUAD, GLASS),
    shape: small(), fall: small(),
    liquid: picture(gl.RGBA8, gl.UNSIGNED_BYTE, true),
    // The page's own picture, copied for the glass to bend.
    seen: { texture: gl.createTexture() },
  };
}

/** Materials and lights, from the tokens. Returns what sets them again. */
export function light(parts) {
  return (tokens) => {
    parts.colours = {
      ground: colour(tokens["color-ground"]),
      ink: colour(tokens["color-ink"]),
      deep: colour(tokens["liquid-glass-deep"]),
      tones: [colour(tokens["liquid-glass-flame"]), colour(tokens["liquid-glass-bloom"]), colour(tokens["liquid-glass-cold"])],
    };
  };
}

/** A pane's corner in px: read once for each size, so that a change and back between two frames is seen; a script's own is taken at once. */
export const corners = (read, known = new WeakMap()) => (element, width, height) => {
  const written = element.style.borderRadius, size = `${width} ${height}`; let corner = written ? { value: written } : known.get(element);
  if (!written && corner?.size !== size) known.set(element, (corner = { value: read(element), size }));
  const round = parseFloat(corner.value) || 0; return Math.min(corner.value.endsWith("%") ? (round / 100) * Math.min(width, height) : round, width / 2, height / 2);
};

/** How far a soft opening fades at its head and at its foot. The page's first has no head to fade. */
export const ends = (height, top, far = Math.min(220, height * 0.3)) => [top < 1 ? 0 : far, far];

/** The panes and openings of the page: which stand near the window, how large and round each is. */
function panes(most, signal, moved) {
  const all = new Set(), near = new Set(), roundOf = corners((element) => getComputedStyle(element).borderTopLeftRadius), words = document.createRange(); let drawn = new Set(), basins = 0;
  const seen = new IntersectionObserver((entries) => (entries.forEach((entry) => (entry.isIntersecting ? near.add(entry.target) : near.delete(entry.target))), moved()), { rootMargin: "30% 0px" }); // what comes near after a scroll was heard is drawn too
  const look = () => {
    const found = new Set(document.querySelectorAll("[data-glass], [data-basin]")); basins = document.querySelectorAll("[data-basin]").length;
    for (const one of found) if (!all.has(one)) { all.add(one); seen.observe(one); }
    for (const one of all) if (!found.has(one)) { all.delete(one); near.delete(one); seen.unobserve(one); }
  };
  const watch = new MutationObserver(look); watch.observe(document.body, { subtree: true, childList: true, attributeFilter: ["data-glass", "data-basin"] }); look();
  signal.addEventListener("abort", () => (seen.disconnect(), watch.disconnect(), drawn.forEach((one) => one.removeAttribute("data-lens"))));
  /** How much of an element is seen: its opacity and that of what holds it, up to its pane. */
  const shown = (element, pane) => {
    let seenAs = 1;
    for (let at = element; at && at !== pane && seenAs > 0; at = at.parentElement) { const style = getComputedStyle(at); seenAs *= style.visibility === "hidden" ? 0 : Number(style.opacity); }
    return seenAs;
  };
  /** A box on the canvas, as its centre and half its sides. */
  const placed = (box, from, grow = 1) => [box.left - from.left + box.width / 2, box.top - from.top + box.height / 2, (box.width / 2) * grow, (box.height / 2) * grow];
  return {
    /** Groups of shapes where they stand on the canvas, at most `most` shapes in all, and openings. */
    read(canvas) {
      const from = canvas.getBoundingClientRect(), middle = window.innerHeight / 2, found = [], unseen = [], holes = [];
      for (const element of near) {
        // An opening stays when only its words are hidden, as in a picture of the liquid alone; a pane that is hidden is not drawn.
        const box = element.getBoundingClientRect(); if (box.width < 4 || box.height < 4 || element.dataset.gone !== undefined) continue; const basin = element.getAttribute("data-basin");
        if (basin !== null) holes.push({ box: placed(box, from), round: roundOf(element, box.width, box.height), soft: basin === "soft" ? ends(box.height, box.top + window.scrollY) : [0, 0] });
        const name = element.getAttribute("data-glass"); if (name === null || element.checkVisibility?.({ visibilityProperty: true }) === false) continue; const faint = element.style.getPropertyValue("--glass");
        if (faint === "0") { unseen.push(element); continue; }
        found.push({ element, box, name, alpha: faint ? Number(faint) : 1, rank: box.bottom < 0 || box.top > window.innerHeight ? 1e6 : name ? -1 : Math.abs(box.top + box.height / 2 - middle) });
      }
      found.sort((one, two) => one.rank - two.rank); const taken = new Set(unseen), groups = new Map();
      for (const one of found.slice(0, most())) {
        taken.add(one.element); const key = one.name || one.element;
        const group = groups.get(key) ?? groups.set(key, { shapes: [], veils: [], melt: 1, alpha: 0, element: one.element }).get(key); const grow = Number(one.element.dataset.grow ?? 1);
        group.shapes.push([...placed(one.box, from, grow), roundOf(one.element, one.box.width, one.box.height) * grow]);
        group.melt = Math.max(group.melt, Number(one.element.dataset.melt) || 1); group.alpha = Math.max(group.alpha, one.alpha);
        for (const veil of one.element.querySelectorAll("[data-veil]")) {
          const strength = shown(veil, one.element); if (strength <= 0.01 || group.veils.length === MOST_VEILS) continue; if (veil.dataset.veil === "words") words.selectNodeContents(veil);
          const box = veil.dataset.veil === "words" ? words.getBoundingClientRect() : veil.getBoundingClientRect(); if (box.width > 1) group.veils.push([...placed(box, from), strength]);
        }
      }
      return { groups: [...groups.values()], holes, whole: basins === 0, taken };
    },
    /** Marks what the shader draws, so that the styles leave its glass to it. */
    mark(taken) { for (const one of drawn) if (!taken.has(one)) one.removeAttribute("data-lens"); for (const one of taken) if (!drawn.has(one)) one.setAttribute("data-lens", ""); drawn = taken; },
  };
}

/**
 * Starts the scene in `container`, which covers the whole page. Returns { update, seek, start,
 * stop, dispose, steps }.
 */
export async function mount(container, tokens) {
  const canvas = document.createElement("canvas");
  // The drawing is kept: at rest only the window is drawn again, and the margin stays as it was.
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  if (!gl) throw new Error("no WebGL 2 here"); const parts = stage(gl); const relight = light(parts); relight(tokens); const listening = new AbortController(), signal = listening.signal;

  // Compiling is waited for where the browser can say when it is done: nothing halts meanwhile.
  const soon = gl.getExtension("KHR_parallel_shader_compile"); const programs = [parts.field, parts.slope, parts.shade, parts.present, parts.glass];
  while (soon && programs.some(({ made }) => !gl.getProgramParameter(made, soon.COMPLETION_STATUS_KHR))) await new Promise(requestAnimationFrame);
  for (const { made } of programs) if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) || "a shader of the liquid does not build");
  const bound = (program) => { gl.useProgram(program.made); return new Proxy(program.at, { get: (at, name) => (at[name] ??= gl.getUniformLocation(program.made, name)) }); };

  // How much is drawn: what a device that cannot keep up gives away, one after another.
  const quality = { soft: 1, each: 0, flat: 0, ratio: 2 }; const stir = Array.from({ length: 6 }, () => [-4000, -4000, 0, 0]);
  const drift = [[0, 0], [0, 0], [0, 0]]; const pointer = { x: 0, y: 0, at: -10, lx: undefined, ly: undefined }; const lamp = { x: undefined, y: 0 }; const focus = [0, 0];
  const touched = { element: null, x: 0, y: 0, amount: 0, aim: 0 }; const mood = { form: null, next: null, tone: null, nextTone: null, turn: 0 };
  const panel = panes(() => (narrow() ? 6 : MOST_SHAPES), signal, () => again()); let ratio = 1, width = 0, height = 0, place = 0, step = 0, tallest;
  let time = 0, flow = 0, beats = 0, beat = 0, pace = 1, rise = 0, level = 0, painted = -1, shown = "", frame = 0, began, scrolled = -1;

  const size = () => {
    ratio = Math.min(window.devicePixelRatio, quality.ratio); tallest = steady(tallest, { width: container.clientWidth, height: window.innerHeight });
    width = tallest.width; const tall = Math.min(Math.ceil(tallest.height * 1.5), container.clientHeight); step = Math.max(1, Math.floor(tallest.height / 8)); if (!width || !tall) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(tall * ratio)) {
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(tall * ratio); height = tall;
      canvas.style.height = `${tall}px`;
      // The liquid's shape is soft: a quarter of the screen's pixels each way, a sixth on a phone.
      const small = Math.min(window.devicePixelRatio, 3) / (narrow() ? 6 : 4) / quality.soft; for (const one of [parts.shape, parts.fall, parts.liquid]) one.size(Math.ceil(width * small), Math.ceil(tall * small));
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, parts.seen.texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, canvas.width, canvas.height, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    painted = -1; shown = "";
  };

  /** The canvas stands where the window is, a margin over it and under it, and is moved in steps. */
  const follow = () => {
    const above = -container.getBoundingClientRect().top, spare = (height - window.innerHeight) / 2;
    const next = Math.max(0, Math.min(container.clientHeight - height, Math.round((above - spare) / step) * step)); if (next === place) return false; place = next;
    canvas.style.top = `${next}px`;
    return true;
  };

  const numbers = (text, fallback) => { const read = (text ?? "").split(/[\s,]+/).filter(Boolean).map(Number); return fallback.map((value, i) => (Number.isFinite(read[i]) ? read[i] : value)); };
  const listen = () => {
    const form = numbers(container.dataset.form, [1, 1.7, 0.6, 0]); const tone = numbers(container.dataset.tones, [0, 1, 2]);
    const same = (one, two) => one.every((value, i) => value === two[i]); if (!mood.form) { mood.form = mood.next = form; mood.tone = mood.nextTone = tone; }
    else if (!same(form, mood.next) || !same(tone, mood.nextTone)) { if (mood.turn > 0.5) { mood.form = mood.next; mood.tone = mood.nextTone; } mood.next = form; mood.nextTone = tone; mood.turn = calm() ? 1 : 0.0001; }
    return { playing: container.dataset.playing !== "false", tempo: Number(container.dataset.tempo) || 84, level: Number(container.dataset.level ?? 1) };
  };

  /** Moves everything on by a step of time. */
  const advance = (seconds, looped) => {
    const passed = Math.min(0.1, Math.max(0, seconds - time)); time = seconds; const said = listen();
    const near = (speed) => (calm() || looped ? 1 : 1 - Math.exp(-passed * speed)); pace += ((said.playing ? 1 : 0.28) - pace) * near(1.4);
    // From the dark, barely lit, the light rises: slowly at first.
    rise += (1 - rise) * near(1.15); if (rise > 0.6) container.dataset.lit = ""; level = Math.max(0, Math.min(1, said.level)) * (0.05 + 0.95 * rise * rise);
    beats += passed * (said.tempo / 60) * (said.playing ? 1 : 0); beat = said.playing && !calm() ? Math.pow(0.5 - 0.5 * Math.cos(Math.PI * 2 * beats), 3) : 0; if (!looped) flow += passed * (0.35 + 0.65 * pace) * (said.tempo / 84);
    // For a recording the liquid goes round, and comes back to where the flow left it.
    const turn = looped ? (seconds / looped) * Math.PI * 2 : 0; if (looped) beat = Math.pow(0.5 - 0.5 * Math.cos(turn * 12), 3);
    FLOWS.forEach(([x, y], i) => { const way = (i === 1 ? -turn : turn) + i * 1.3; drift[i] = [flow * x + (Math.cos(way) - Math.cos(i * 1.3)) * 0.2, flow * y + (Math.sin(way) - Math.sin(i * 1.3)) * 0.2]; });
    if (mood.turn > 0) { mood.turn = Math.min(1, mood.turn + passed / 2.2); if (mood.turn >= 1) { mood.form = mood.next; mood.tone = mood.nextTone; mood.turn = 0; } }
    for (const one of stir) { one[2] *= Math.exp(-passed * 1.6); one[3] *= Math.exp(-passed * 1.6); }
    touched.amount += (touched.aim - touched.amount) * near(touched.aim ? 14 : 2.6);
  };

  /** What every program that works out the liquid's light is told. */
  const lit = (program) => {
    const u = bound(program), { colours } = parts, tones = (of) => of.flatMap((i) => colours.tones[i] ?? colours.tones[0]);
    gl.uniform1i(u.uField, 0); gl.uniform1i(u.uSlope, 1); gl.uniform2f(u.uSize, width, height); gl.uniform2fv(u.uFocus, focus); gl.uniform2f(u.uLight, lamp.x, lamp.y);
    gl.uniform3fv(u.uGround, colours.ground); gl.uniform3fv(u.uDeep, colours.deep); gl.uniform3fv(u.uInk, colours.ink); gl.uniform3fv(u.uTone, tones(mood.tone));
    gl.uniform3fv(u.uNextTone, tones(mood.nextTone)); gl.uniform1f(u.uTurn, mood.turn); gl.uniform1f(u.uLevel, level); gl.uniform1f(u.uBeat, beat);
    gl.uniform1f(u.uMid, parts.mid); gl.uniform1f(u.uTall, narrow() ? Math.max(390, window.innerHeight * 0.62) : 390); return u;
  };
  const into = (picture) => { gl.bindFramebuffer(gl.FRAMEBUFFER, picture.frame); gl.viewport(0, 0, picture.width, picture.height); };
  const held = (unit, picture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, picture?.texture ?? null); };

  /** The liquid into its small pictures: its shape, its slope, and its colour. */
  const pour = () => {
    gl.disable(gl.BLEND); for (let unit = 0; unit < 4; unit++) held(unit, null); let u = bound(parts.field); into(parts.shape);
    gl.uniform2f(u.uRes, parts.shape.width, parts.shape.height); gl.uniform2f(u.uOrigin, 0, place + window.scrollY * -0.3); gl.uniform2f(u.uSize, width, height);
    gl.uniform2fv(u.uDrift, drift.flat()); gl.uniform4fv(u.uForm, mood.form); gl.uniform4fv(u.uNext, mood.next); gl.uniform1f(u.uTurn, mood.turn);
    gl.uniform1f(u.uFold, narrow() ? FOLD.narrow : FOLD.wide); gl.uniform1i(u.uOctaves, 3); gl.uniform1f(u.uMid, parts.mid); gl.uniform4fv(u.uStir, stir.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3);
    u = bound(parts.slope); into(parts.fall); held(0, parts.shape); gl.uniform1i(u.uField, 0); gl.uniform2f(u.uRes, parts.fall.width, parts.fall.height);
    gl.uniform1f(u.uPer, parts.shape.width / width); gl.uniform1f(u.uMid, parts.mid); gl.drawArrays(gl.TRIANGLES, 0, 3);
    held(1, parts.fall); u = lit(parts.shade); into(parts.liquid); gl.uniform2f(u.uRes, parts.liquid.width, parts.liquid.height); gl.drawArrays(gl.TRIANGLES, 0, 3); held(2, parts.liquid); gl.generateMipmap(gl.TEXTURE_2D);
  };

  /** The page: its ground, the liquid in its openings, a copy of that, then each pane over it. At
      rest the rows the window shows are drawn and no others. */
  const paint = ({ groups, holes, whole }, rest) => {
    const top = canvas.getBoundingClientRect().top, row = (y) => Math.max(0, Math.min(canvas.height, Math.round((height - y) * ratio)));
    const from = rest ? row(window.innerHeight - top + 16) : 0, rows = (rest ? row(-top - 16) : canvas.height) - from; if (rows <= 0) return; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, canvas.width, rows);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
    const [red, green, blue] = parts.colours.ground.map((value) => Math.pow(value, 1 / 2.2)); gl.clearColor(red, green, blue, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    held(0, parts.shape); held(1, parts.fall); held(2, parts.liquid); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); let u = lit(parts.present);
    gl.uniform1i(u.uLiquid, 2); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform1f(u.uHigh, canvas.height); gl.uniform1f(u.uRatio, ratio); gl.uniform2f(u.uWindow, -top - 2, window.innerHeight - top + 2);
    // Where the canvas ends and the page goes on, the liquid fades into the ground.
    gl.uniform2f(u.uEnds, place > 0 ? 0 : -1e4, place + height < container.clientHeight - 1 ? height : 1e5);
    for (const hole of whole ? [{ box: [width / 2, height / 2, width / 2, height / 2], round: 0, soft: [0, 0] }] : holes) {
      const [x, y, w, h] = hole.box; gl.uniform4f(u.uQuad, x - w - 1, y - h - 1, w * 2 + 2, h * 2 + 2); gl.uniform4f(u.uHole, x, y, w, h);
      gl.uniform1f(u.uRound, hole.round); gl.uniform2f(u.uSoft, ...hole.soft); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    held(3, parts.seen); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, from, 0, from, canvas.width, rows);
    u = bound(parts.glass); gl.uniform1i(u.uLiquid, 2); gl.uniform1i(u.uSeen, 3); gl.uniform2f(u.uSize, width, height); gl.uniform3fv(u.uDeep, parts.colours.deep); gl.uniform3fv(u.uInk, parts.colours.ink);
    gl.uniform1f(u.uHigh, canvas.height); gl.uniform1f(u.uRatio, ratio); gl.uniform3f(u.uLamp, lamp.x, lamp.y, 340);
    // Dispersion is a trace of colour at the rim on a large screen, and none on a phone.
    gl.uniform1f(u.uFlat, quality.flat); gl.uniform1f(u.uSplit, narrow() ? 0 : 1);
    for (const group of groups) {
      const shapes = group.shapes.slice(0, MOST_SHAPES); const largest = Math.max(...shapes.map(([, , w, h]) => Math.min(w, h))), melt = Math.max(1, group.melt);
      // The quad holds the pane, its neck, and its shadow, and no more.
      const reach = 18 + Math.min(largest, 80) * 0.45 + melt * 0.25; gl.uniform1f(u.uMain, largest); const left = Math.min(...shapes.map(([x, , w]) => x - w)) - reach, up = Math.min(...shapes.map(([, y, , h]) => y - h)) - reach;
      const right = Math.max(...shapes.map(([x, , w]) => x + w)) + reach, down = Math.max(...shapes.map(([, y, , h]) => y + h)) + reach + 6 + Math.min(largest, 80) * 0.12;
      gl.uniform4f(u.uQuad, left, up, right - left, down - up); gl.uniform1i(u.uCount, shapes.length); gl.uniform4fv(u.uBox, shapes.flatMap(([x, y, w, h]) => [x, y, w, h]));
      gl.uniform1fv(u.uRound, shapes.map((shape) => shape[4])); gl.uniform1f(u.uMelt, melt); gl.uniform1f(u.uAlpha, group.alpha); gl.uniform1i(u.uVeils, group.veils.length);
      if (group.veils.length) { gl.uniform4fv(u.uVeil, group.veils.flatMap(([x, y, w, h]) => [x, y, w, h])); gl.uniform1fv(u.uVeilOn, group.veils.map((veil) => veil[4])); }
      gl.uniform1f(u.uSwell, group.element.hasAttribute("data-glass-beat") ? beat * 3 : 0);
      const pressed = touched.element && (touched.element === group.element || (group.element.dataset.glass && touched.element.dataset.glass === group.element.dataset.glass));
      gl.uniform4f(u.uTouch, touched.x, touched.y, pressed ? touched.amount : 0, 190); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.SCISSOR_TEST);
  };

  /** One frame: the liquid as often as it needs, the panes whenever they or the light have moved. */
  const draw = (seconds, looped, forced) => {
    advance(seconds, looped); const moved = follow(); const box = canvas.getBoundingClientRect();
    // The lamp is where the pointer is, or drifts; the glow is under what the page is about, in the window.
    const idle = seconds - pointer.at > 3 || looped; const around = looped ? (seconds / looped) * Math.PI * 2 : seconds * 0.23; const ax = idle ? width * (0.26 + 0.1 * Math.cos(around)) : pointer.x - box.left;
    const ay = idle ? window.innerHeight * (0.08 + 0.06 * Math.sin(around)) - box.top : pointer.y - box.top; const ease = lamp.x === undefined || looped || calm() ? 1 : 0.09;
    lamp.x = (lamp.x ?? ax) + (ax - (lamp.x ?? ax)) * ease; lamp.y = lamp.y + (ay - lamp.y) * ease; const about = document.querySelector("[data-glass-focus]")?.getBoundingClientRect();
    focus[0] = about ? about.left - box.left + about.width / 2 : width / 2; focus[1] = Math.min(window.innerHeight * 0.75, Math.max(window.innerHeight * 0.25, about ? about.top + about.height / 2 : window.innerHeight * 0.46)) - box.top; const read = panel.read(canvas); panel.mark(read.taken);
    const now = JSON.stringify([read.groups.map((group) => [group.shapes.map((s) => s.map(Math.round)), group.veils.map((v) => Math.round(v[4] * 20)), group.alpha]), read.holes.map((hole) => hole.box.map(Math.round)), Math.round(lamp.x / 3), Math.round(lamp.y / 3), Math.round(touched.amount * 30)]);
    // A resting liquid is poured 20 times a second and no more; a running one at most 60.
    const due = forced || moved || looped || mood.turn > 0 || seconds - painted >= Math.max(quality.each, pace > 0.6 ? 1 / 62 : 1 / 21) - 0.002; if (due) { pour(); painted = seconds; } else if (now === shown) return;
    // The margin beyond the window costs only while the page is scrolled.
    paint(read, !forced && !moved && !looped && seconds - scrolled > 0.3); shown = now;
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      const box = container.getBoundingClientRect(); const x = event.clientX, y = event.clientY - box.top - window.scrollY * 0.3;
      if (pointer.lx !== undefined && time - pointer.at < 0.3) {
        const vx = Math.max(-70, Math.min(70, x - pointer.lx)), vy = Math.max(-70, Math.min(70, y - pointer.ly)); stir.pop(); stir.unshift([x, y, vx * 1.5, vy * 1.5]);
      }
      Object.assign(pointer, { x: event.clientX, y: event.clientY, at: time, lx: x, ly: y });
    },
    { passive: true, signal },
  );
  window.addEventListener(
    "pointerdown",
    (event) => {
      const element = event.target instanceof Element && event.target.closest("[data-glass]"); if (!element) return; const box = canvas.getBoundingClientRect();
      Object.assign(touched, { element, x: event.clientX - box.left, y: event.clientY - box.top, aim: 1 }); pointer.x = event.clientX; pointer.y = event.clientY; pointer.at = time;
    },
    { passive: true, signal },
  ); for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => (touched.aim = 0), { passive: true, signal });
  // While no loop runs, the panes are drawn again when one is moved or reshaped, over the liquid as it is.
  const again = () => !frame && draw(time, 0, false); window.addEventListener("scroll", () => ((scrolled = time), again()), { passive: true, signal });

  canvas.setAttribute("aria-hidden", "true"); Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", width: "100%" }); container.prepend(canvas);
  const reshaped = new MutationObserver((records) => records.some(({ target }) => target.matches("[data-glass]")) && again()); reshaped.observe(document.body, { subtree: true, attributeFilter: ["style", "data-grow"] });
  const resized = new ResizeObserver(() => (size(), draw(time, 0, !frame))); resized.observe(container); window.addEventListener("resize", () => (size(), draw(time, 0, !frame)), { passive: true, signal });
  size(); draw(0, 0, true);

  const stop = () => { cancelAnimationFrame(frame); frame = 0; began = undefined; };
  const loop = (milliseconds) => { began ??= milliseconds - time * 1000; draw((milliseconds - began) / 1000); frame = requestAnimationFrame(loop); }; const resize = () => { canvas.width = 0; size(); draw(time, 0, true); };
  const takes = (key, to) => { const full = quality[key]; return { take: () => ((quality[key] = to), resize()), undo: () => ((quality[key] = full), resize()) }; };

  return {
    update(next) { relight(next); draw(time, 0, true); },
    seek(seconds) { stop(); if (seconds < time) time = seconds; rise = 1; draw(seconds, 8, true); },
    start() { if (frame) return; if (calm()) draw(time, 0, true); else frame = requestAnimationFrame(loop); },
    stop,
    dispose() { stop(); listening.abort(); resized.disconnect(); reshaped.disconnect(); delete container.dataset.lit; gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove(); },
    // The liquid is soft and nobody sees it go small; then it is poured half as often; then the
    // glass stops bending and only frosts; the pixels of the page go last.
    steps: [takes("soft", 1.5), takes("each", 1 / 31), takes("flat", 1), takes("ratio", 1.25)],
  };
}
