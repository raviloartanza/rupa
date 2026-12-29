// A calm, deep liquid, and glass over it, in WebGL 2 with no library. The canvas lies behind the
// page's text. Every element with `data-glass` is a pane: the shader draws glass where that element
// stands and bends the liquid under it. Panes that give `data-glass` one name run together like drops
// (`data-melt`: how many px apart they still hold a neck; `data-grow`, 0 to 1: drawn smaller while it
// forms). In a pane, `data-veil` marks where words stand: dense there, clear elsewhere ("words" takes
// the text's own box). Where the page has `data-basin` elements, the liquid is seen in those openings
// alone, on the ground; "soft" ends softly, at its foot and, below the page's top, at its head. The
// element marked `data-glass-focus` has the light of the liquid under it, and its one lip of light.
//
// The liquid lies in the page as a lake lies in a landscape: what stands at a point of it is told by
// that point and the time alone, never by the scroll or the window's height. It is soft and slow:
// worked out small, at most 30 times a second, and enlarged under the glass, which is drawn at every
// frame at the screen's own resolution. The canvas is the window and half as much again, stands in
// the page like any block, and is moved in steps.
//
// Its container says what it does: data-playing ("false" all but rests it), data-tempo (beats a
// minute: a slightly fuller or slower flow, nothing pulses), data-form ("scale warp twist seed") and
// data-tones ("0 1" or "1 0": which of the two colours leads), a change of either rolls it over once, and
// data-level (0 to 1 of light). The scene writes data-lit on it once its light has risen.
export const files = {};
export const tokenNames = ["color-ground", "color-ink", "liquid-glass-deep", "liquid-glass-flame", "liquid-glass-bloom", "liquid-glass-glint"];

const MOST_SHAPES = 8, MOST_VEILS = 8; // the shaders' own bounds
/** CSS px from one fold of the liquid to the next: a laptop's window shows three, a phone's two. */
const FOLD = { wide: 560, narrow: 430 };
/** How far the liquid's noise drifts in a second, at a middle tempo: a fold goes a few px in that. */
const DRIFT = 0.0062;
const TURN = 4; // seconds in which a new song's form rolls the liquid over
const WAKE = 20; // px: the most the liquid gives way to a pointer
const HELD = 0.3; // seconds a finger rests before it is taken for a hold, not the start of a scroll
const narrow = () => window.matchMedia("(max-width: 767px)").matches; const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (value, least, most) => Math.min(most, Math.max(least, value));
/** The height the canvas is sized by: the tallest window seen at this width, so that a phone's
    browser bar, which comes and goes, never resizes it. */
export function steady(held, now) { return !held || now.width !== held.width || now.height > held.height || now.height < held.height * 0.75 ? { width: now.width, height: now.height } : held; }

/** CSS px to one point of the liquid's small picture: a quarter of the screen's pixels each way, an
    eighth on a phone, and a whole number, so that the picture's grid stays where the page is. */
export const texelOf = (ratio, narrow, soft = 1) => Math.max(2, Math.round(((narrow ? 8 : 4) * soft) / Math.min(ratio, 3)));
export const led = (asked) => (asked[0] === 1 ? [1, 0, 2] : [0, 1, 2]); // which of the two main colours leads; the third is the light

/** Where the canvas's top stands in the page: around the window, moved in steps of about an eighth of
    it, each a whole number of the small picture's points and of the screen's pixels. */
export function placed(above, { canvas, page, window: seen }, texel) {
  const step = Math.max(1, Math.ceil(seen / 8 / (texel * 4))) * texel * 4;
  const most = Math.ceil(Math.max(0, page - canvas) / (texel * 4)) * texel * 4;
  return clamp(Math.round((above - (canvas - seen) / 2) / step) * step, 0, most);
}

/** The one wake a pointer leaves: [x, y, shift x, shift y] on the page. It grows and dies over time,
    so that nothing of it begins or ends at once. A mouse or a pen leaves one as it goes; a finger
    only once it has been held, so that a scroll, which takes it away sooner, never does. */
export function waking() {
  const head = { x: 0, y: 0 }, shift = [0, 0]; let aim = { x: 0, y: 0 }, moved = -1e9, finger = null, much = 0;
  return {
    go(x, y, now) { aim = { x, y }; moved = now; },
    put(x, y, now) { finger = { x, y, since: now, moved: false }; }, lift() { finger = null; }, // lifted, or taken by a scroll
    carry(x, y) { if (finger) Object.assign(finger, { x, y, moved: true }); },
    step(now, passed) {
      if (finger?.moved && now - finger.since >= HELD) { aim = { x: finger.x, y: finger.y }; moved = now; finger.moved = false; }
      const goal = now - moved < 0.2 ? 1 : 0; if (much < 0.01) Object.assign(head, aim); // not yet seen: it starts where the pointer is
      much += (goal - much) * (1 - Math.exp(-passed * (goal ? 3 : 1.4)));
      const lead = 1 - Math.exp(-passed * 6), dx = (aim.x - head.x) * lead, dy = (aim.y - head.y) * lead; head.x += dx; head.y += dy;
      // Its shift follows how fast it goes, and is never longer than the most.
      let vx = passed ? (dx / passed) * 0.06 : 0, vy = passed ? (dy / passed) * 0.06 : 0; const long = Math.hypot(vx, vy); if (long > WAKE) { vx *= WAKE / long; vy *= WAKE / long; }
      const near = 1 - Math.exp(-passed * 5); shift[0] += (vx - shift[0]) * near; shift[1] += (vy - shift[1]) * near;
      return [head.x, head.y, shift[0] * much, shift[1] * much];
    },
  };
}

const FULL = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
const QUAD = `#version 300 es
uniform vec4 uQuad; uniform vec2 uSize; void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = (uQuad.xy + c * uQuad.zw) / uSize; gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;

const HEAD = `precision highp float; precision highp int; precision highp sampler2D;`;
/** A grain that hides the steps of eight bits, the same at the same point. */
const dither = (at) => `(fract(52.9829189 * fract(dot(${at}, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0`;
// The liquid, small: thick folds, two or three across a window, long and soft, lit on their slope.
const LIQUID = `#version 300 es
${HEAD} uniform vec2 uRes, uOrigin, uDrift, uFocus, uReach; uniform vec4 uForm, uNext, uWake; uniform float uTexel, uFold, uTurn, uLevel; uniform vec2 uRing;
uniform vec3 uGround, uDeep, uTone[3], uNextTone[3]; out vec4 o;
vec2 grad(ivec2 i) { uvec2 v = uvec2(i) * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return vec2(v & 65535u) / 32767.5 - 1.0; }
// Noise with its slope: (value, d/dx, d/dy).
vec3 noised(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = grad(i), gb = grad(i + ivec2(1, 0)), gc = grad(i + ivec2(0, 1)), gd = grad(i + ivec2(1, 1));
  float a = dot(ga, f), b = dot(gb, f - vec2(1, 0)), c = dot(gc, f - vec2(0, 1)), d = dot(gd, f - vec2(1, 1)), k = a - b - c + d;
  return vec3(a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * k, ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * k + vec2(b, c) - a));
}
// The colour at a point of the page, in linear light. form: how close the folds stand, how far they
// swirl, which way they lie, and a seed.
vec3 liquid(vec2 px, vec4 form, vec3 lead, vec3 follow, vec3 glint) {
  float fold = uFold / form.x; vec2 u = px / fold + form.w * vec2(7.3, 3.1);
  // A broad swell, and a swirl drawn from it: the folds wind as something thick does, and none breaks into islands.
  vec3 a = noised(u * 0.45 + uDrift), b = noised(u * 0.45 + vec2(5.2, 1.3) - uDrift.yx);
  vec2 w = u * 0.55 + vec2(a.x, b.x) * 1.3; mat2 wide = mat2(0.55) + 0.585 * mat2(a.y, b.y, a.z, b.z);
  vec3 c = noised(w + vec2(1.7, 9.2) + uDrift.yx), d = noised(w + vec2(8.3, 2.8) - uDrift);
  float swirl = form.y * 0.36; vec2 q = u + swirl * vec2(c.x, d.x); mat2 bent = mat2(1.0) + swirl * (mat2(c.y, d.y, c.z, d.z) * wide);
  float lie = form.z * 0.3 + 0.35; vec2 dir = vec2(sin(lie), cos(lie)), over = vec2(dir.y, -dir.x * 1.4) * 0.55;
  float one = 6.2831853 * dot(q, dir), two = 6.2831853 * dot(q, over) + 1.7;
  // One flank of a fold is steeper, and a longer swell crosses them: they grow broad and thin.
  float wave = cos(one) + 0.14 * cos(2.0 * one - 1.1) + 0.42 * cos(two);
  vec2 slope = -6.2831853 * ((sin(one) + 0.28 * sin(2.0 * one - 1.1)) * dir + 0.42 * sin(two) * over);
  vec3 e = noised(u * 0.5 + vec2(11.7, 4.4) - uDrift * 0.6); float high = 0.72 + 0.6 * e.x;
  float h = wave * high; vec2 g = ((slope * bent) * high + wave * 0.3 * e.yz) / fold;
  vec3 N = normalize(vec3(-g * fold * 0.16, 1.0)); const vec3 L = vec3(-0.458, -0.66, 0.596); vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  // Dark for the most part, the one colour on what stands up, the colour beside it melting into it.
  vec3 tone = mix(lead, follow, smoothstep(-0.4, 0.4, a.x + b.x * 0.5)); float up = smoothstep(-1.1, 1.1, h);
  vec3 col = mix(uGround, uDeep, smoothstep(0.05, 0.7, up));
  col = mix(col, tone, smoothstep(0.42, 0.98, up) * (0.4 + 0.6 * smoothstep(-0.4, 0.4, e.x)));
  float lit = max(dot(N, L), 0.0); col *= 0.3 + 1.05 * lit * lit;
  // Wet: a broad sheen runs along a fold where it turns to the light.
  float shine = max(dot(N, H), 0.0);
  col += mix(tone, glint, 0.45) * (pow(shine, 9.0) * 0.07 + pow(shine, 22.0) * 0.09) * smoothstep(0.1, 0.9, up);
  // The light comes from under what the page is about, and falls off into the dusk.
  vec2 away = (px - uFocus) / uReach; float near = exp(-dot(away, away) * 1.1);
  col = col * (0.62 + 0.75 * near) + tone * near * near * (0.035 + 0.05 * up);
  // One clean lip of light, a few px wide at any slope, where a fold passes just under the drop.
  vec2 from = (px - uFocus) / uRing; float far = (length(from) - 1.0) / 0.22, side = smoothstep(0.35, 0.95, dot(normalize(from + 1e-4), vec2(0.5, 0.866)));
  float off = (h - 0.3) / max(length(g), 0.0015), facing = smoothstep(0.25, 0.85, -dot(normalize(g + 1e-6), normalize(L.xy)));
  col += mix(glint, tone, 0.2) * exp(-off * off / 14.0) * exp(-far * far) * side * facing * 0.75;
  return col;
}
vec3 neutral(vec3 c) {
  float x = min(c.r, min(c.g, c.b)); c -= x < 0.08 ? x - 6.25 * x * x : 0.04; float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
  float top = 1.0 - 0.0576 / (peak - 0.52); c *= top / peak; return mix(c, vec3(top), 1.0 - 1.0 / (0.15 * (peak - top) + 1.0));
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); vec2 px = uOrigin + at * uTexel;
  vec2 from = px - uWake.xy; px -= uWake.zw * exp(-dot(from, from) / 52000.0);
  vec3 col;
  if (uTurn <= 0.0) col = liquid(px, uForm, uTone[0], uTone[1], uTone[2]);
  else {
    // A new song rolls it over once: the old form goes up and away as the new comes from below.
    float low = clamp(0.5 - (px.y - uFocus.y) / (uReach.y * 2.4), 0.0, 1.0), w = smoothstep(0.0, 1.0, uTurn * 1.8 - low * 0.8);
    col = mix(liquid(px + vec2(0.0, w * 90.0), uForm, uTone[0], uTone[1], uTone[2]), liquid(px - vec2(0.0, (1.0 - w) * 90.0), uNext, uNextTone[0], uNextTone[1], uNextTone[2]), w);
  }
  o = vec4(pow(neutral(mix(uGround, col, uLevel)), vec3(1.0 / 2.2)) + ${dither("floor(px / uTexel)")}, 1.0);
}`;

// Read by four taps that weigh like a cubic, so that enlarged a small picture shows no steps.
const SMOOTH = `
vec4 smoothly(sampler2D map, vec2 uv) {
  vec2 size = vec2(textureSize(map, 0)), at = uv * size - 0.5, i = floor(at), f = at - i; vec2 one = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, two = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, four = f * f * f / 6.0;
  vec2 low = one + two, high = 1.0 - low, a = (i - 0.5 + two / low) / size, b = (i + 1.5 + four / high) / size;
  return low.y * (low.x * textureLod(map, a, 0.0) + high.x * textureLod(map, vec2(b.x, a.y), 0.0))
    + high.y * (low.x * textureLod(map, vec2(a.x, b.y), 0.0) + high.x * textureLod(map, b, 0.0));
}`;

const BOX = `
float box(vec2 p, vec4 b, float r) { vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }`;

// The page under the glass, in one opening: the liquid enlarged, ending softly where the canvas does.
const PRESENT = `#version 300 es
${HEAD} uniform sampler2D uLiquid; uniform vec2 uSpan, uEnds; uniform float uHigh, uRatio, uPlace, uRound; uniform vec2 uSoft; uniform vec4 uHole; out vec4 o;
${SMOOTH}${BOX}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uRatio; float a = clamp(0.5 - box(p, uHole, uRound) * uRatio, 0.0, 1.0); if (uSoft.x > 0.0) a *= smoothstep(0.0, uSoft.x, p.y - uHole.y + uHole.w); if (uSoft.y > 0.0) a *= smoothstep(0.0, uSoft.y, uHole.y + uHole.w - p.y);
  a *= smoothstep(uEnds.x, uEnds.x + 90.0, p.y) * smoothstep(uEnds.y, uEnds.y - 90.0, p.y); if (a <= 0.0) discard;
  vec3 col = smoothly(uLiquid, vec2(p.x / uSpan.x, 1.0 - p.y / uSpan.y)).rgb; o = vec4((col + ${dither("floor(vec2(p.x, p.y + uPlace) * uRatio)")}) * a, a);
}`;

/** The page under the glass as it was last drawn, put on the canvas again. */
const AGAIN = `#version 300 es
${HEAD} uniform sampler2D uUnder; out vec4 o;
void main() { o = texelFetch(uUnder, ivec2(gl_FragCoord.xy), 0); }`;

// One pane, or several that run together: a true lens at the rim, denser the larger it is and where
// words stand, an edge lit from the pointer, its own shadow. It bends uSeen; thick, it reads the liquid.
const GLASS = `#version 300 es
${HEAD} uniform sampler2D uLiquid, uSeen; uniform float uHigh, uRatio, uMelt, uAlpha, uFlat, uMain, uSplit; uniform int uCount, uVeils;
uniform vec4 uBox[8], uVeil[8], uTouch; uniform float uRound[8], uVeilOn[8]; uniform vec3 uLamp, uDeep, uInk; uniform vec2 uSpan; out vec4 o;
${BOX}
float field(vec2 p, out float size, out vec2 centre) {
  float d = 1e5; size = 0.0; centre = p;
  for (int i = 0; i < uCount; i++) {
    float di = box(p, uBox[i], uRound[i]); float h = clamp(0.5 + 0.5 * (di - d) / uMelt, 0.0, 1.0); d = mix(di, d, h) - uMelt * h * (1.0 - h); size = mix(min(uBox[i].z, uBox[i].w), size, h); centre = mix(uBox[i].xy, centre, h);
  }
  return d;
}
vec2 spot(vec2 p) { return vec2(p.x / uSpan.x, 1.0 - p.y / uSpan.y); }
vec3 seen(vec2 p) { return pow(texture(uSeen, vec2(p.x * uRatio, uHigh - p.y * uRatio) / vec2(textureSize(uSeen, 0))).rgb, vec3(2.2)); }
// Behind: as sharp as the screen where the glass is clear, softer from the liquid's small copies where thick.
vec3 under(vec2 p, float lod) {
  vec2 uv = spot(p); vec3 sharp = lod < 0.8 ? seen(p) : vec3(0.0), soft = vec3(0.0);
  if (lod > 0.2) {
    vec2 t = exp2(lod) * 2.2 / uSpan; soft = pow(0.25 * (textureLod(uLiquid, uv + t * vec2(0.9, 0.35), lod).rgb + textureLod(uLiquid, uv - t * vec2(0.9, 0.35), lod).rgb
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
    // The glass absorbs by the palette's deep: light falls, colour stays; under words, 4.5 to 1 for the softer ink.
    vec3 tint = uDeep / max(max(uDeep.r, uDeep.g), max(uDeep.b, 1e-4)); col *= mix(vec3(1.0), mix(vec3(1.0), tint, 0.3), max(veil, 0.45 * smoothstep(0.1, 0.8, x) * thick));
    float here = dot(col, vec3(0.2126, 0.7152, 0.0722)), most = mix(0.4, 0.078, veil), knee = most * 0.6;
    if (here > knee) { float kept = knee + (most - knee) * (1.0 - exp(-(here - knee) / (most - knee))); col *= kept / here; here = kept; }
    col = max(mix(vec3(here), col, 1.0 + 0.08 * veil), 0.0);
  } else { float least = mix(0.45, 0.62, thick); col = mix(col, col * (1.0 - least) + least, veil); }
  vec2 to = normalize(uLamp.xy - p); float facing = dot(n, to); vec3 white = mix(vec3(1.0), clamp(pow(textureLod(uLiquid, spot(p + n * 26.0), 2.0).rgb, vec3(2.2)) * 3.0, 0.0, 1.0), 0.3);
  float line = 1.0 - smoothstep(0.35, 1.7, abs(d + 1.25)); col += white * line * (0.1 + 1.0 * pow(max(facing, 0.0), 2.4) + 0.66 * pow(max(-facing, 0.0), 3.0));
  col += white * pow(max(facing, 0.0), 3.0) * pow(1.0 - x, 3.0) * 0.14; vec3 N = normalize(vec3(n * pow(1.0 - x, 1.6) * 2.6, 1.0)); vec3 H = normalize(normalize(vec3(uLamp.xy - p, uLamp.z)) + vec3(0.0, 0.0, 1.0));
  col += vec3(pow(max(dot(N, H), 0.0), 120.0)) * 0.7 * smoothstep(0.02, 0.1, x) * (1.0 - smoothstep(0.26, 0.5, x)) * smoothstep(34.0, 90.0, size) * pow(max(facing, 0.0), 14.0); vec2 touch = p - uTouch.xy;
  col += white * uTouch.z * (0.024 - 0.019 * veil) * exp(-dot(touch, touch) / (uTouch.w * uTouch.w)); col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + ${dither("gl_FragCoord.xy")}; float a = aa + shade * (1.0 - aa); o = vec4(col * aa, a) * uAlpha;
}`;

/** A CSS colour, in any notation a browser reads, as linear light. */
function colour(value) {
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); paint.fillStyle = value; paint.fillRect(0, 0, 1, 1);
  const data = paint.getImageData(0, 0, 1, 1).data; return [data[0], data[1], data[2]].map((byte) => Math.pow(byte / 255, 2.2));
}

/** What stands in the scene: its programs, the small picture of the liquid, and the page under the glass. */
export function stage(gl) {
  const shader = (type, source) => { const made = gl.createShader(type); gl.shaderSource(made, source); gl.compileShader(made); return made; };
  const program = (vertex, fragment) => { const made = gl.createProgram(); for (const part of [shader(gl.VERTEX_SHADER, vertex), shader(gl.FRAGMENT_SHADER, fragment)]) gl.attachShader(made, part); gl.linkProgram(made); return { made, at: {} }; };
  /** A texture that can be drawn into. */
  const picture = (mipped) => { const texture = gl.createTexture(), frame = gl.createFramebuffer();
    const size = (width, height) => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); made.width = width; made.height = height;
    };
    const made = { texture, frame, size, width: 1, height: 1 }; return made; };
  return { liquid: program(FULL, LIQUID), present: program(QUAD, PRESENT), again: program(FULL, AGAIN), glass: program(QUAD, GLASS), small: picture(true), under: picture(false) };
}

/** Materials and lights, from the tokens. Returns what sets them again. */
export function light(parts) {
  return (tokens) => {
    const tones = [colour(tokens["liquid-glass-flame"]), colour(tokens["liquid-glass-bloom"]), colour(tokens["liquid-glass-glint"])];
    parts.colours = { ground: colour(tokens["color-ground"]), ink: colour(tokens["color-ink"]), deep: colour(tokens["liquid-glass-deep"]), tones };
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

/** The box of the largest pane in an element, or its own: what the light lies under. */
function largest(element) {
  if (!element) return; const boxes = [...element.querySelectorAll("[data-glass]")].map((pane) => pane.getBoundingClientRect());
  return boxes.sort((one, two) => two.width * two.height - one.width * one.height)[0] ?? element.getBoundingClientRect();
}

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
  const shown = (element, pane) => { let seenAs = 1;
    for (let at = element; at && at !== pane && seenAs > 0; at = at.parentElement) { const style = getComputedStyle(at); seenAs *= style.visibility === "hidden" ? 0 : Number(style.opacity); }
    return seenAs;
  };
  /** A box on the canvas, as its centre and half its sides. */
  const laid = (box, from, grow = 1) => [box.left - from.left + box.width / 2, box.top - from.top + box.height / 2, (box.width / 2) * grow, (box.height / 2) * grow];
  return {
    /** Groups of shapes where they stand on the canvas, at most `most` shapes in all, and openings. */
    read(canvas) {
      const from = canvas.getBoundingClientRect(), middle = window.innerHeight / 2, found = [], unseen = [], holes = [];
      for (const element of near) {
        // An opening stays when only its words are hidden, as in a picture of the liquid alone; a pane that is hidden is not drawn.
        const box = element.getBoundingClientRect(); if (box.width < 4 || box.height < 4 || element.dataset.gone !== undefined) continue; const basin = element.getAttribute("data-basin");
        if (basin !== null) holes.push({ box: laid(box, from), round: roundOf(element, box.width, box.height), soft: basin === "soft" ? ends(box.height, box.top + window.scrollY) : [0, 0] });
        const name = element.getAttribute("data-glass"); if (name === null || element.checkVisibility?.({ visibilityProperty: true }) === false) continue; const faint = element.style.getPropertyValue("--glass");
        if (faint === "0") { unseen.push(element); continue; }
        found.push({ element, box, name, alpha: faint ? Number(faint) : 1, rank: box.bottom < 0 || box.top > window.innerHeight ? 1e6 : name ? -1 : Math.abs(box.top + box.height / 2 - middle) });
      }
      found.sort((one, two) => one.rank - two.rank); const taken = new Set(unseen), groups = new Map();
      for (const one of found.slice(0, most())) {
        taken.add(one.element); const key = one.name || one.element;
        const group = groups.get(key) ?? groups.set(key, { shapes: [], veils: [], melt: 1, alpha: 0, element: one.element }).get(key); const grow = Number(one.element.dataset.grow ?? 1);
        group.shapes.push([...laid(one.box, from, grow), roundOf(one.element, one.box.width, one.box.height) * grow]);
        group.melt = Math.max(group.melt, Number(one.element.dataset.melt) || 1); group.alpha = Math.max(group.alpha, one.alpha);
        for (const veil of one.element.querySelectorAll("[data-veil]")) {
          const strength = shown(veil, one.element); if (strength <= 0.01 || group.veils.length === MOST_VEILS) continue; if (veil.dataset.veil === "words") words.selectNodeContents(veil);
          const box = veil.dataset.veil === "words" ? words.getBoundingClientRect() : veil.getBoundingClientRect(); if (box.width > 1) group.veils.push([...laid(box, from), strength]);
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
  // The drawing is kept: where nothing has changed it stays as it is.
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  if (!gl) throw new Error("no WebGL 2 here"); const parts = stage(gl); const relight = light(parts); relight(tokens); const listening = new AbortController(), signal = listening.signal;

  // Compiling is waited for where the browser can say when it is done: nothing halts meanwhile.
  const soon = gl.getExtension("KHR_parallel_shader_compile"); const programs = [parts.liquid, parts.present, parts.again, parts.glass];
  while (soon && programs.some(({ made }) => !gl.getProgramParameter(made, soon.COMPLETION_STATUS_KHR))) await new Promise(requestAnimationFrame);
  for (const { made } of programs) if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) || "a shader of the liquid does not build");
  const bound = (program) => { gl.useProgram(program.made); return new Proxy(program.at, { get: (at, name) => (at[name] ??= gl.getUniformLocation(program.made, name)) }); };

  // How much is drawn: what a device that cannot keep up gives away, one after another.
  const quality = { soft: 1, each: 0, flat: 0, ratio: 2 }; const wake = waking(); let wash = [0, 0, 0, 0];
  const focus = { x: undefined, y: 0, wide: 600, high: 320 }; const pointer = { x: 0, y: 0, at: -10, much: 0 };
  const touched = { element: null, x: 0, y: 0, amount: 0, aim: 0 }; const mood = { form: null, next: null, tone: null, nextTone: null, turn: 0 };
  const panel = panes(() => (narrow() ? 6 : MOST_SHAPES), signal, () => again()); let ratio = 1, width = 0, height = 0, texel = 4, place = 0, tallest;
  let time = 0, flow = 0, pace = 1, tempo, rise = 0, level = 0, painted = -1, under = "", shown = "", frame = 0, began, scrolled = -1, lap = 0;

  const size = () => {
    ratio = Math.min(window.devicePixelRatio, quality.ratio); tallest = steady(tallest, { width: container.clientWidth, height: window.innerHeight });
    texel = texelOf(window.devicePixelRatio, narrow(), quality.soft); width = tallest.width; const tall = Math.ceil(Math.min(tallest.height * 1.5, container.clientHeight) / texel) * texel; if (!width || !tall) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(tall * ratio)) {
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(tall * ratio); height = tall;
      canvas.style.height = `${tall}px`; parts.under.size(canvas.width, canvas.height);
    }
    parts.small.size(Math.ceil(width / texel), height / texel);
    painted = -1; under = shown = "";
  };

  /** The canvas stands where the window is, a margin over it and under it, and is moved in steps. */
  const follow = () => { const next = placed(-container.getBoundingClientRect().top, { canvas: height, page: container.clientHeight, window: tallest.height }, texel);
    if (next === place) return false; place = next; canvas.style.top = `${next}px`; return true;
  };
  const numbers = (text, fallback) => { const read = (text ?? "").split(/[\s,]+/).filter(Boolean).map(Number); return fallback.map((value, i) => (Number.isFinite(read[i]) ? read[i] : value)); };
  const listen = () => {
    const form = numbers(container.dataset.form, [1, 1.7, 0.6, 0]); const tone = numbers(container.dataset.tones, [0, 1]);
    const same = (one, two) => one.every((value, i) => value === two[i]); if (!mood.form) { mood.form = mood.next = form; mood.tone = mood.nextTone = tone; }
    else if (!same(form, mood.next) || !same(tone, mood.nextTone)) { if (mood.turn > 0.5) { mood.form = mood.next; mood.tone = mood.nextTone; } mood.next = form; mood.nextTone = tone; mood.turn = calm() ? 1 : 0.0001; }
    return { playing: container.dataset.playing !== "false", tempo: Number(container.dataset.tempo) || 84, level: Number(container.dataset.level ?? 1) };
  };

  /** Moves everything on by a step of time. */
  const advance = (seconds, looped) => {
    const passed = Math.min(0.1, Math.max(0, seconds - time)); time = seconds; lap = looped; const said = listen(), still = calm() || looped;
    const near = (speed) => (still ? 1 : 1 - Math.exp(-passed * speed));
    // Play and pause change the flow, and the light, over two and a half seconds.
    const goal = said.playing ? 1 : 0.25; pace = still ? goal : pace + clamp(goal - pace, -passed * 0.3, passed * 0.3);
    tempo = (tempo ?? said.tempo) + (said.tempo - (tempo ?? said.tempo)) * near(0.8);
    // From the dark, barely lit, the light rises: slowly at first.
    rise += (1 - rise) * near(1.15); if (rise > 0.6) container.dataset.lit = ""; level = clamp(said.level, 0, 1) * (0.05 + 0.95 * rise * rise) * (0.82 + 0.24 * (pace - 0.25));
    // A song in play flows a little fuller or slower by its tempo.
    if (!looped && !calm()) flow += passed * pace * clamp(0.85 + (tempo - 66) / 150, 0.8, 1.2) * DRIFT;
    if (mood.turn > 0) { mood.turn = calm() ? 1 : Math.min(1, mood.turn + passed / TURN); if (mood.turn >= 1) { mood.form = mood.next; mood.tone = mood.nextTone; mood.turn = 0; } }
    wash = calm() || looped ? [0, 0, 0, 0] : wake.step(seconds, passed);
    pointer.much += ((seconds - pointer.at < 3 && !looped ? 1 : 0) - pointer.much) * near(2.5);
    touched.amount += (touched.aim - touched.amount) * near(touched.aim ? 14 : 2.6);
  };
  const into = (picture) => { gl.bindFramebuffer(gl.FRAMEBUFFER, picture?.frame ?? null); gl.viewport(0, 0, picture?.width ?? canvas.width, picture?.height ?? canvas.height); };
  const held = (unit, picture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, picture?.texture ?? null); };

  /** The liquid into its small picture, where the canvas stands. */
  const pour = (looped) => {
    gl.disable(gl.BLEND); held(0, null); const u = bound(parts.liquid), { colours } = parts, tones = (of) => led(of).flatMap((i) => colours.tones[i]); into(parts.small);
    // For a recording the liquid goes round, and comes back to where the flow left it.
    const turn = looped ? (time / looped) * Math.PI * 2 : 0, round = DRIFT * 1.3;
    gl.uniform2f(u.uDrift, flow + round * (Math.cos(turn) - 1), flow * 0.6 + round * Math.sin(turn));
    gl.uniform2f(u.uRes, parts.small.width, parts.small.height); gl.uniform2f(u.uOrigin, 0, place); gl.uniform1f(u.uTexel, texel);
    gl.uniform2f(u.uFocus, focus.x, focus.y); gl.uniform2f(u.uReach, narrow() ? 330 : Math.max(520, width * 0.4), narrow() ? 400 : 430); gl.uniform2f(u.uRing, focus.wide / 2 + 44, focus.high / 2 + 44);
    gl.uniform1f(u.uFold, narrow() ? FOLD.narrow : FOLD.wide); gl.uniform4fv(u.uForm, mood.form); gl.uniform4fv(u.uNext, mood.next); gl.uniform1f(u.uTurn, mood.turn);
    gl.uniform3fv(u.uGround, colours.ground); gl.uniform3fv(u.uDeep, colours.deep); gl.uniform3fv(u.uTone, tones(mood.tone)); gl.uniform3fv(u.uNextTone, tones(mood.nextTone));
    gl.uniform1f(u.uLevel, level); gl.uniform4fv(u.uWake, wash); gl.drawArrays(gl.TRIANGLES, 0, 3); held(2, parts.small); gl.generateMipmap(gl.TEXTURE_2D);
  };

  /** The rows of the canvas, from its foot: all, or the window's and a quarter of one around it. */
  const band = (all) => {
    const top = canvas.getBoundingClientRect().top, spare = window.innerHeight / 4, row = (y) => clamp(Math.round((height - y) * ratio), 0, canvas.height);
    const from = all ? 0 : row(window.innerHeight - top + spare); return [from, (all ? canvas.height : row(-top - spare)) - from];
  };

  /** The page under the glass: its ground, and the liquid in its openings. */
  const ground = ({ holes, whole }, [from, rows]) => {
    held(2, parts.small); into(parts.under); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, canvas.width, rows); gl.disable(gl.BLEND);
    const [red, green, blue] = parts.colours.ground.map((value) => Math.pow(value, 1 / 2.2)); gl.clearColor(red, green, blue, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = bound(parts.present);
    gl.uniform1i(u.uLiquid, 2); gl.uniform2f(u.uSize, width, height); gl.uniform2f(u.uSpan, parts.small.width * texel, parts.small.height * texel);
    gl.uniform1f(u.uHigh, canvas.height); gl.uniform1f(u.uRatio, ratio); gl.uniform1f(u.uPlace, place);
    // Where the canvas ends and the page goes on, the liquid fades into the ground.
    gl.uniform2f(u.uEnds, place > 0 ? 0 : -1e4, place + height < container.clientHeight - 1 ? height : 1e5);
    for (const hole of whole ? [{ box: [width / 2, height / 2, width / 2, height / 2], round: 0, soft: [0, 0] }] : holes) {
      const [x, y, w, h] = hole.box; gl.uniform4f(u.uQuad, x - w - 1, y - h - 1, w * 2 + 2, h * 2 + 2); gl.uniform4f(u.uHole, x, y, w, h);
      gl.uniform1f(u.uRound, hole.round); gl.uniform2f(u.uSoft, ...hole.soft); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.SCISSOR_TEST);
  };

  /** The canvas: what lies under the glass, then each pane over it. */
  const paint = ({ groups }, [from, rows]) => {
    into(null); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, canvas.width, rows); gl.disable(gl.BLEND);
    held(3, parts.under); let u = bound(parts.again); gl.uniform1i(u.uUnder, 3); gl.drawArrays(gl.TRIANGLES, 0, 3);
    held(2, parts.small); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    u = bound(parts.glass); gl.uniform1i(u.uLiquid, 2); gl.uniform1i(u.uSeen, 3); gl.uniform2f(u.uSize, width, height); gl.uniform2f(u.uSpan, parts.small.width * texel, parts.small.height * texel);
    gl.uniform3fv(u.uDeep, parts.colours.deep); gl.uniform3fv(u.uInk, parts.colours.ink); gl.uniform1f(u.uHigh, canvas.height); gl.uniform1f(u.uRatio, ratio);
    // Dispersion is a trace of colour at the rim on a large screen, and none on a phone.
    gl.uniform1f(u.uFlat, quality.flat); gl.uniform1f(u.uSplit, narrow() ? 0 : 1);
    const mouse = [pointer.x, pointer.y - place], around = lap ? (time / lap) * Math.PI * 2 : time * 0.15; // in a loop, once round
    for (const group of groups) {
      const shapes = group.shapes.slice(0, MOST_SHAPES); const largest = Math.max(...shapes.map(([, , w, h]) => Math.min(w, h))), melt = Math.max(1, group.melt);
      // The quad holds the pane, its neck, and its shadow, and no more.
      const reach = 18 + Math.min(largest, 80) * 0.45 + melt * 0.25; gl.uniform1f(u.uMain, largest); const left = Math.min(...shapes.map(([x, , w]) => x - w)) - reach, up = Math.min(...shapes.map(([, y, , h]) => y - h)) - reach;
      const right = Math.max(...shapes.map(([x, , w]) => x + w)) + reach, down = Math.max(...shapes.map(([, y, , h]) => y + h)) + reach + 6 + Math.min(largest, 80) * 0.12;
      gl.uniform4f(u.uQuad, left, up, right - left, down - up); gl.uniform1i(u.uCount, shapes.length); gl.uniform4fv(u.uBox, shapes.flatMap(([x, y, w, h]) => [x, y, w, h]));
      gl.uniform1fv(u.uRound, shapes.map((shape) => shape[4])); gl.uniform1f(u.uMelt, melt); gl.uniform1f(u.uAlpha, group.alpha); gl.uniform1i(u.uVeils, group.veils.length);
      if (group.veils.length) { gl.uniform4fv(u.uVeil, group.veils.flatMap(([x, y, w, h]) => [x, y, w, h])); gl.uniform1fv(u.uVeilOn, group.veils.map((veil) => veil[4])); }
      // Each pane's lamp drifts up and to its left, or is at the pointer: a scroll changes neither.
      const idle = [(left + right) / 2 - width * (0.24 - 0.08 * Math.cos(around)), (up + down) / 2 - tallest.height * (0.4 - 0.05 * Math.sin(around))];
      gl.uniform3f(u.uLamp, idle[0] + (mouse[0] - idle[0]) * pointer.much, idle[1] + (mouse[1] - idle[1]) * pointer.much, 340);
      const pressed = touched.element && (touched.element === group.element || (group.element.dataset.glass && touched.element.dataset.glass === group.element.dataset.glass));
      gl.uniform4f(u.uTouch, touched.x, touched.y, pressed ? touched.amount : 0, 190); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.SCISSOR_TEST);
  };

  /** One frame: the liquid as often as it needs, the panes whenever they or the light have moved. */
  const draw = (seconds, looped, forced) => {
    advance(seconds, looped); const moved = follow(); const box = canvas.getBoundingClientRect();
    // The light lies under what the page is about, at its place in the page, and follows it softly.
    const about = largest(document.querySelector("[data-glass-focus]")), x = about ? about.left - box.left + about.width / 2 : width / 2;
    const y = about ? place + about.top - box.top + about.height / 2 : Math.min(tallest.height, container.clientHeight) * 0.46; const soft = focus.x === undefined || looped || calm() ? 1 : 0.06;
    focus.x = (focus.x ?? x) + (x - (focus.x ?? x)) * soft; focus.y += (y - focus.y) * soft;
    focus.wide += ((about?.width ?? 600) - focus.wide) * soft; focus.high += ((about?.height ?? 320) - focus.high) * soft;
    const read = panel.read(canvas); panel.mark(read.taken);
    // Poured 30 times a second running, 20 resting, and at every frame while something is on the move.
    const busy = mood.turn > 0 || rise < 0.98 || Math.abs(wash[2]) + Math.abs(wash[3]) > 0.3;
    const due = forced || moved || looped || seconds - painted >= Math.max(quality.each, busy ? 1 / 62 : pace > 0.6 ? 1 / 31 : 1 / 21) - 0.002;
    if (due) { pour(looped); painted = seconds; }
    const holes = JSON.stringify([place, read.whole, read.holes.map((hole) => hole.box.map(Math.round))]); const dirty = due || holes !== under; under = holes;
    const now = JSON.stringify([read.groups.map((group) => [group.shapes.map((s) => s.map(Math.round)), group.veils.map((v) => Math.round(v[4] * 20)), group.alpha]), pointer.much > 0.01 ? [pointer.x, pointer.y, Math.round(pointer.much * 50)] : 0, Math.round(touched.amount * 30)]);
    if (!dirty && now === shown) return; shown = now;
    // The margin beyond the window is drawn when the canvas moves, and while the page is scrolled.
    const rows = band(forced || moved || looped || seconds - scrolled < 0.3); if (rows[1] <= 0) return;
    if (dirty) ground(read, rows); paint(read, rows);
  };
  const at = (event) => { const box = container.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
  /** The pointer's place in the page, for the lamp on the glass. */
  const stand = (event) => { const [x, y] = at(event); Object.assign(pointer, { x, y, at: time }); };
  /** A finger pulls at the liquid or at the drop: not where something else is pressed or typed in. */
  const onLiquid = (target) => target instanceof Element && (target.closest("[data-glass-focus]") || !target.closest("a, button, input, select, textarea, label, [data-glass]"));
  const hear = (type, then) => window.addEventListener(type, then, { passive: true, signal });
  hear("pointermove", (event) => {
    if (event.pointerType === "touch") wake.carry(...at(event)); else wake.go(...at(event), time);
    if (event.pointerType !== "touch" || touched.aim) stand(event);
  });
  hear("pointerdown", (event) => {
    if (event.pointerType === "touch" && event.isPrimary && onLiquid(event.target)) wake.put(...at(event), time);
    const element = event.target instanceof Element && event.target.closest("[data-glass]"); if (!element) return; const box = canvas.getBoundingClientRect();
    Object.assign(touched, { element, x: event.clientX - box.left, y: event.clientY - box.top, aim: 1 }); stand(event);
  });
  for (const type of ["pointerup", "pointercancel"]) hear(type, () => ((touched.aim = 0), wake.lift()));
  // While no loop runs, the panes are drawn again when one is moved or reshaped, over the liquid as it is.
  const again = () => !frame && draw(time, lap, false); hear("scroll", () => ((scrolled = time), again()));

  canvas.setAttribute("aria-hidden", "true"); Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", width: "100%" }); container.prepend(canvas);
  const reshaped = new MutationObserver((records) => records.some(({ target }) => target.matches("[data-glass]")) && again()); reshaped.observe(document.body, { subtree: true, attributeFilter: ["style", "data-grow"] });
  const resized = new ResizeObserver(() => (size(), draw(time, lap, !frame))); resized.observe(container); hear("resize", () => (size(), draw(time, lap, !frame)));
  size(); draw(0, 0, true);
  const stop = () => { cancelAnimationFrame(frame); frame = 0; began = undefined; };
  const loop = (milliseconds) => { began ??= milliseconds - time * 1000; draw((milliseconds - began) / 1000); frame = requestAnimationFrame(loop); }; const resize = () => { canvas.width = 0; size(); draw(time, lap, true); };
  const takes = (key, to) => { const full = quality[key]; return { take: () => ((quality[key] = to), resize()), undo: () => ((quality[key] = full), resize()) }; };
  return {
    update(next) { relight(next); draw(time, lap, true); },
    seek(seconds) { stop(); if (seconds < time) time = seconds; rise = 1; draw(seconds, 8, true); },
    start() { if (frame) return; if (calm()) draw(time, lap, true); else frame = requestAnimationFrame(loop); },
    stop,
    dispose() { stop(); listening.abort(); resized.disconnect(); reshaped.disconnect(); delete container.dataset.lit; gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove(); },
    // Nobody sees the soft liquid go small; then poured half as often; then the glass only frosts; then fewer pixels.
    steps: [takes("soft", 1.5), takes("each", 1 / 15), takes("flat", 1), takes("ratio", 1.25)],
  };
}
