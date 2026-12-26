// The room's shaders. Pictures and grounds are read and written as a page shows them and no
// tone is mapped, so a preview on a slab is the preview, pixel for pixel. Where light is added
// or reflected, that is done in linear colour and written back as sRGB; how far a light reaches
// is tuned as it looks, and raised to the same weight in linear colour. Lengths are CSS pixels
// at the plane of the slab in front.

/** How many slabs throw light at once, into the mist and onto the floor. */
export const SOURCES = 16;

/** The 8 by 5 points of a preview's colour (DESIGN.md, Light from the work). */
export const SAMPLES = { x: 8, y: 5 };

const COLOUR = /* glsl */ `
  vec3 toLinear(vec3 c) {
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
  }

  vec3 toSrgb(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  }

  /* How much of a light, as it looks, is this much of it in linear colour. */
  float asLinear(float much) {
    return pow(max(much, 0.0), 2.2);
  }

  /* Half a step of 8 bits either way, so that mist and dark areas show no bands. */
  float noise(vec2 at) {
    return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  }
`;

/** A preview's colour at a point of its picture, from the atlas of all of them. */
const LAMP = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uRows;

  vec3 lamp(vec2 at, float row) {
    vec2 point = clamp(at, 0.0, 1.0) * vec2(${SAMPLES.x - 1}.0, ${SAMPLES.y - 1}.0) + 0.5;
    return texture(uAtlas, vec2(point.x / ${SAMPLES.x}.0, (row * ${SAMPLES.y}.0 + point.y) / (uRows * ${SAMPLES.y}.0))).rgb;
  }

  /* A colour as a lamp would give it: its hue kept and its grey taken out. Colour carries
     in the room; a white or grey picture lights it only faintly, so that no preview washes
     it out. */
  vec3 vivid(vec3 colour, float much) {
    float grey = dot(colour, vec3(0.299, 0.587, 0.114));
    float chroma = max(max(colour.r, colour.g), colour.b) - min(min(colour.r, colour.g), colour.b);
    return clamp(mix(vec3(grey), colour, much), 0.0, 1.0) * mix(0.42, 1.0, smoothstep(0.04, 0.42, chroma));
  }
`;

const ROUNDED = /* glsl */ `
  float rounded(vec2 point, vec2 half_, float radius) {
    vec2 q = abs(point) - half_ + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }
`;

/** A full picture, without a camera. */
export const SCREEN_VERTEX = /* glsl */ `
  out vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/* ------------------------------------------------------------------ slabs */

/**
 * The light the slabs beside throw on a slab is soft: it is worked out at the corners of the
 * slab's mesh (room.ts), a few hundred of them, and laid between them, in place of at each of
 * its millions of pixels.
 */
export const SLAB_VERTEX = /* glsl */ `
  uniform vec2 uHalf;
  uniform vec4 uNear[6];

  in float aSide;
  out vec2 vUv;
  out float vSide;
  out vec2 vFacing;
  out vec2 vLocal;
  out vec2 vRoom;
  /* The spill of the slabs beside, in linear colour; and how much of it there is, as it looks
     and in linear colour. */
  out vec3 vSpill;
  out vec2 vSpilt;

  ${COLOUR}
  ${LAMP}

  void main() {
    vUv = uv;
    vSide = aSide;
    vFacing = normal.xy;
    vLocal = position.xy;

    // Each throws its own colours from where it stands.
    vSpill = vec3(0.0);
    vSpilt = vec2(0.0);
    for (int i = 0; i < 6; i++) {
      vec4 near = uNear[i];
      if (near.w <= 0.0) continue;
      vec2 from = position.xy - near.xy;
      vec2 closest = clamp(from, -uHalf, uHalf);
      float distance_ = length(from - closest);
      float fall = exp(-distance_ / (min(uHalf.x, uHalf.y) * 0.34)) * near.w;
      if (aSide > 0.5) fall = near.w * max(0.0, dot(normal.xy, normalize(near.xy))) * 1.6;
      if (fall < 0.004) continue;
      vSpill += toLinear(vivid(lamp(closest / uHalf * 0.5 + 0.5, near.z), 1.55)) * asLinear(fall);
      vSpilt += vec2(fall, asLinear(fall));
    }

    vec4 room = modelMatrix * vec4(position, 1.0);
    vRoom = room.xy;
    gl_Position = projectionMatrix * viewMatrix * room;
  }
`;

export const SLAB_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec4 uCrop;
  uniform vec2 uHalf;
  uniform float uRadius;
  uniform vec3 uGround;
  uniform float uLight;
  uniform float uShown;
  uniform float uOpacity;
  uniform float uAnswer;
  uniform float uFlat;
  uniform vec3 uInto;
  uniform float uMelt;
  uniform vec2 uFog;
  uniform vec2 uFogMiddle;
  uniform float uSheen;
  uniform float uTime;
  uniform float uMiddle;

  in vec2 vUv;
  in float vSide;
  in vec2 vFacing;
  in vec2 vLocal;
  in vec2 vRoom;
  in vec3 vSpill;
  in vec2 vSpilt;

  out vec4 outColour;

  ${COLOUR}
  ${ROUNDED}

  vec3 picture(vec2 at) {
    return texture(uMap, at * uCrop.xy + uCrop.zw).rgb;
  }

  void main() {
    // A slab dims with its distance from the middle, and a little across its own face
    // towards the edges of the room. Distances are in places of the lattice.
    vec2 away = abs(vRoom - uFogMiddle) / uFog;
    vec2 square = away * away;
    float reach = sqrt(sqrt(dot(square, square)));
    float presence = mix(1.0, mix(0.37, 0.64, uLight), smoothstep(0.12, 0.95, uMiddle));
    presence *= mix(1.0, mix(0.55, 0.7, uLight), smoothstep(1.15, 2.2, uMiddle));
    presence *= mix(1.0, mix(0.68, 0.8, uLight), smoothstep(0.66, 1.55, reach));
    presence = mix(presence, 1.0, uAnswer * (1.0 - uLight * 0.3));
    presence = mix(presence * uShown, 1.0, uFlat);

    vec3 colour;
    float alpha = 1.0;
    if (vSide > 0.5) {
      // The thickness: lit by its own picture's edge, brightest on top.
      vec2 edge = clamp(vUv, 0.015, 0.985);
      vec3 own = uHasMap > 0.5 ? picture(edge) : mix(uGround, vec3(0.5), 0.2);
      float top = max(vFacing.y, 0.0);
      float under = max(-vFacing.y, 0.0);
      colour = mix(own * 0.8 + 0.07, own * 0.45 + 0.5, uLight);
      colour += top * mix(0.16, 0.2, uLight);
      colour *= 1.0 - under * 0.4;
      colour = toSrgb(toLinear(colour) + toLinear(toSrgb(vSpill) * mix(0.55, 0.12, uLight)));
    } else {
      float edge = rounded(vLocal, uHalf, uRadius);
      float soft = max(fwidth(edge), 0.001);
      alpha = clamp(0.5 - edge / soft, 0.0, 1.0);
      if (alpha <= 0.0) discard;

      if (uHasMap > 0.5) {
        colour = picture(vUv);
      } else {
        // Loading: a dark slab with a slow sheen.
        float band = fract((vUv.x * 0.8 + vUv.y * 0.35) - uTime * 0.28);
        float glint = smoothstep(0.0, 0.18, band) * smoothstep(0.36, 0.18, band);
        colour = mix(uGround, vec3(mix(1.0, 0.0, uLight)), 0.07 + glint * 0.06);
      }

      float rest = 1.0 - uFlat;
      float much = min(vSpilt.x * mix(0.34, 0.12, uLight), mix(0.3, 0.1, uLight)) * rest;
      // Less than this would not change a pixel by one step.
      if (much > 0.004) {
        vec3 tint = vSpill / vSpilt.y;
        vec3 own = toLinear(colour);
        vec3 lit = mix(1.0 - (1.0 - own) * (1.0 - tint), tint, uLight);
        colour = toSrgb(mix(own, lit, pow(much, mix(1.5, 1.0, uLight))));
      }

      // The lit edge: a hairline that catches the light from above.
      float inner = -edge;
      float rim = 1.0 - smoothstep(0.0, 1.7, inner);
      float above = smoothstep(0.0, 1.0, vUv.y);
      float catching = mix(0.07, 0.34, above * above * above);
      if (uSheen >= 0.0) {
        float along = (vUv.x + (1.0 - vUv.y)) * 0.5;
        float pass = (along - (uSheen * 1.6 - 0.3)) / 0.12;
        float flash = exp(-pass * pass);
        catching += flash * 0.75;
        colour += flash * 0.05;
      }
      colour = mix(colour, vec3(1.0), rim * catching * rest);
      // In the white studio the lower edge is in the slab's own shade.
      colour *= 1.0 - rim * (1.0 - above) * 0.22 * uLight * rest;
    }

    // What is far is greyer before it is gone.
    float grey = dot(colour, vec3(0.299, 0.587, 0.114));
    colour = mix(vec3(grey), colour, mix(0.62, 1.0, smoothstep(0.2, 0.9, presence)));
    // A slab that is dimmed is dithered; one in full is its preview, untouched.
    float dimmed = 1.0 - step(0.999, presence);
    vec3 seen = mix(uGround, colour, presence) + noise(gl_FragCoord.xy) * dimmed / 255.0;
    // The panel flown into ends as one colour, the very one of the page that comes: undithered.
    outColour = vec4(mix(seen, uInto, uMelt), alpha * uOpacity);
  }
`;

/* ------------------------------------------------- soft shadows, mode Light */

export const SHADOW_VERTEX = /* glsl */ `
  out vec2 vLocal;
  void main() {
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHADOW_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec2 uHalf;
  uniform float uStrength;

  in vec2 vLocal;
  out vec4 outColour;

  ${ROUNDED}

  void main() {
    float deep = rounded(vLocal + vec2(0.0, 30.0), uHalf - 10.0, 40.0);
    float close_ = rounded(vLocal + vec2(0.0, 7.0), uHalf - 6.0, 16.0);
    float shade = (1.0 - smoothstep(-44.0, 62.0, deep)) * 0.24 + (1.0 - smoothstep(-6.0, 18.0, close_)) * 0.12;
    outColour = vec4(0.2, 0.15, 0.1, shade * uStrength);
  }
`;

/* -------------------------------------------------- the colours of a preview */

/** Averages a picture down to its 8 by 5 points. */
export const SAMPLE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform vec4 uCrop;

  in vec2 vUv;
  out vec4 outColour;

  ${COLOUR}

  void main() {
    vec2 cell = vec2(1.0 / ${SAMPLES.x}.0, 1.0 / ${SAMPLES.y}.0);
    vec2 corner = floor(vUv / cell) * cell;
    vec3 sum = vec3(0.0);
    for (int y = 0; y < 5; y++) {
      for (int x = 0; x < 5; x++) {
        vec2 at = corner + cell * (vec2(float(x), float(y)) + 0.5) / 5.0;
        sum += toLinear(texture(uMap, at * uCrop.xy + uCrop.zw).rgb);
      }
    }
    outColour = vec4(toSrgb(sum / 25.0), 1.0);
  }
`;

/* -------------------------------------------------- the light in the mist */

/**
 * The light every slab in view throws behind and around itself, at a small size: it is
 * soft. Written at half strength, so that several lamps can add up.
 */
export const FIELD_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec2 uSize;
  uniform vec4 uRects[${SOURCES}];
  uniform vec2 uLamps[${SOURCES}];
  uniform int uCount;

  in vec2 vUv;
  out vec4 outColour;

  ${COLOUR}
  ${LAMP}

  void main() {
    vec2 at = vec2(vUv.x, 1.0 - vUv.y) * uSize;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${SOURCES}; i++) {
      if (i >= uCount) break;
      vec4 rect = uRects[i];
      vec2 from = at - rect.xy;
      vec2 closest = clamp(from, -rect.zw, rect.zw);
      vec2 out_ = from - closest;
      // It reaches about one panel, further across than up.
      float reach = min(rect.z, rect.w) * 1.15;
      float distance_ = length(out_ * vec2(0.85, 1.0)) / reach;
      if (distance_ > 1.4) continue;
      vec2 point = closest / rect.zw * 0.5 + 0.5;
      point.y = 1.0 - point.y;
      // Further out the light is broader: drawn from nearer the middle of the picture.
      point = mix(point, vec2(0.5), min(0.6, distance_ * 0.55));
      float fall = exp(-distance_ * distance_ * 3.2) * 0.8 + exp(-distance_ * 2.4) * 0.2;
      sum += toLinear(vivid(lamp(point, uLamps[i].x), 1.8)) * asLinear(fall * uLamps[i].y);
    }
    // Written encoded, which keeps the dark parts in 8 bits.
    outColour = vec4(toSrgb(sum) * 0.5, 1.0);
  }
`;

/* ------------------------------------------------------------- the room */

const ROOM = /* glsl */ `
  uniform sampler2D uField;
  uniform vec2 uSize;
  uniform vec3 uGround;
  uniform vec3 uAccent;
  uniform float uAccentShown;
  uniform float uLight;

  ${COLOUR}

  /* The ground with the light on it, as shown. The light is linear: it adds to the ground in
     the dark, and in the white studio tints it by about 12% at most. */
  vec3 lit(vec3 ground, vec3 light, float strength) {
    vec3 shown = toSrgb(light);
    vec3 base = toLinear(ground);
    vec3 glow = toLinear((1.0 - exp(-shown * 1.7)) * 0.7 * strength);
    vec3 dark = base + glow * (1.0 - base);
    float most = max(max(shown.r, shown.g), max(shown.b, 0.001));
    vec3 white = mix(base, toLinear(shown / most * 0.97), min(0.17, most * 0.28) * strength);
    return toSrgb(mix(dark, white, uLight));
  }
`;

/** The mist and the light in it are soft: they are worked out small and laid large
    (LAY_FRAGMENT), in place of at each pixel of the window. */
export const MIST_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uShade;

  in vec2 vUv;
  out vec4 outColour;

  ${ROOM}

  void main() {
    vec3 light = toLinear(texture(uField, vUv).rgb * 2.0);
    // The colour of the panel in front, faint in the mist behind it and overhead.
    vec2 pool = (vUv - vec2(0.5, 0.62)) * vec2(1.5, 1.9);
    light += toLinear(uAccent * uAccentShown * exp(-dot(pool, pool) * 2.0) * 0.11);
    vec3 colour = lit(uGround, light, 1.0);
    // The corners of the room fall away.
    vec2 edge = (vUv - vec2(0.5, 0.55)) * vec2(1.7, 1.55);
    colour *= 1.0 - smoothstep(0.35, 1.45, length(edge)) * mix(0.42, 0.07, uLight) * uShade;
    outColour = vec4(colour, 1.0);
  }
`;

/** A soft picture laid over the window, dithered at the window's own size so that no bands show. */
export const LAY_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;

  in vec2 vUv;
  out vec4 outColour;

  ${COLOUR}

  void main() {
    outColour = vec4(texture(uMap, vUv).rgb + noise(gl_FragCoord.xy) / 255.0, 1.0);
  }
`;

/** The floor's colour is soft, as all it shows is blurred: it is worked out small, over the
    floor's own lines alone, and laid large (FLOOR_FRAGMENT). */
export const FLOOR_COLOUR_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uMirror;
  uniform float uTop;
  uniform float uDepth;
  uniform float uMirrored;

  in vec2 vUv;
  out vec4 outColour;

  ${ROOM}

  void main() {
    float fromTop = (1.0 - vUv.y) * uDepth;
    float down = fromTop / uDepth;

    // Below the line the wall is seen again, upside down and ever softer. Even at the line
    // it is blurred by more than a point of the mirror, which is drawn at a quarter of the
    // window's size: less than that shows its points as stairs.
    vec2 at = vec2(vUv.x, 1.0 - (uTop + fromTop) / uSize.y);
    vec3 seen = vec3(0.0);
    if (uMirrored > 0.0) {
      vec2 spread = vec2(1.0, 1.0) / uSize * mix(7.0, 26.0, down);
      float lod = mix(1.5, 3.2, down);
      seen = toLinear(textureLod(uMirror, at, lod).rgb) * 0.28;
      seen += toLinear(textureLod(uMirror, at + vec2(spread.x, 0.0), lod).rgb) * 0.18;
      seen += toLinear(textureLod(uMirror, at - vec2(spread.x, 0.0), lod).rgb) * 0.18;
      seen += toLinear(textureLod(uMirror, at + vec2(spread.x * 0.4, spread.y), lod).rgb) * 0.18;
      seen += toLinear(textureLod(uMirror, at - vec2(spread.x * 0.4, spread.y), lod).rgb) * 0.18;
    }

    // The light of what stands above, lying on the floor.
    vec2 above = vec2(vUv.x, 1.0 - (uTop - fromTop * 1.6) / uSize.y);
    vec3 light = toLinear(texture(uField, above).rgb * 2.0);
    light += toLinear(uAccent * uAccentShown * 0.05);

    // Darker than the wall in the dark, so that what it mirrors and the light lying on it
    // stand out of it, as on polished stone.
    vec3 floor_ = uGround * mix(mix(0.72, 0.5, down), mix(0.95, 1.01, down), uLight);
    vec3 colour = lit(floor_, light, mix(1.0, 0.3, down));
    float polish = mix(mix(0.8, 0.08, pow(down, 0.8)), mix(0.34, 0.02, pow(down, 0.7)), uLight);
    // A mirror adds what it shows to the dark, and in the white studio veils the floor with it.
    vec3 own = toLinear(colour);
    vec3 shine = mix(own + seen * (1.0 - own), seen, uLight);
    outColour = vec4(toSrgb(mix(own, shine, pow(polish, mix(1.1, 0.8, uLight)) * uMirrored)), 1.0);
  }
`;

export const FLOOR_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform sampler2D uField;
  uniform vec2 uSize;
  uniform float uTop;
  uniform float uDepth;
  uniform float uShown;
  uniform float uLight;

  in vec2 vUv;
  out vec4 outColour;

  ${COLOUR}

  void main() {
    float fromTop = (1.0 - vUv.y) * uSize.y - uTop;
    if (fromTop < -1.0) discard;
    vec3 colour = texture(uMap, vec2(vUv.x, 1.0 - max(fromTop, 0.0) / uDepth)).rgb;

    // Where the floor begins, it catches what is above it: the one sharp thing on it.
    float line = exp(-max(fromTop, 0.0) / 1.3);
    if (line > 0.004) {
      vec2 above = vec2(vUv.x, 1.0 - (uTop - max(fromTop, 0.0) * 1.6) / uSize.y);
      float middle = 1.0 - smoothstep(0.15, 0.52, abs(vUv.x - 0.5));
      // The field holds the light as it is shown, at half strength.
      vec3 light = texture(uField, above).rgb * 2.0;
      colour += mix((light * 0.2 + 0.05) * middle, vec3(-0.07) * middle, uLight) * line;
    }

    float cover = clamp(fromTop + 1.0, 0.0, 1.0);
    outColour = vec4(colour + noise(gl_FragCoord.xy) / 255.0, uShown * cover);
  }
`;
