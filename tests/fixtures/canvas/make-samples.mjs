// Draws the lab's sample previews: fifteen invented front pages in clearly different
// styles, each moving in a loop of six seconds, as public/lab-canvas/<slug>-<view>.mp4 with
// its first frame as .avif. Run by hand: node tests/fixtures/canvas/make-samples.mjs
// (slugs as arguments to draw only those). The real previews are recorded from the themes.

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";

const FPS = 30;
const SECONDS = 6;
const OUT = new URL("../../../public/lab-canvas/", import.meta.url).pathname;
// Smaller than the real previews on a phone, so that so few bytes do not break into blocks.
const VIEWS = { desktop: [1280, 800, "135k", "300k"], mobile: [360, 778, "46k", "240k"] };
// Soft gradients and moving type break into blocks first: the two large ones get more.
const FINER = { aurora: ["210k", "420k"], paper: ["200k", "400k"] };
/** Frames drawn at once. */
const AT_ONCE = 4;

const TAU = Math.PI * 2;
const wave = (t, shift = 0) => Math.sin(TAU * (t + shift));
const n = (value) => Math.round(value * 10) / 10;

const rect = (x, y, w, h, fill, r = 0, extra = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const text = (x, y, size, fill, words, extra = "", family = "DejaVu Sans") =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${n(size)}" fill="${fill}" ${extra}>${words}</text>`;
const bold = 'font-weight="700"';
const middle = 'text-anchor="middle"';

/** The measures a scene draws by: a unit, the margin, and whether it stands upright. */
function measures(w, h) {
  const tall = h > w;
  const u = tall ? w / 54 : w / 128;
  return { w, h, tall, u, m: (tall ? 4 : 7) * u };
}

/** A thin navigation: a mark, a name, a few words, and a button. */
function nav({ w, u, m, tall }, ink, name, accent, ground) {
  let out = circle(m + 1.6 * u, m * 0.9, 1.6 * u, accent) + text(m + 4.6 * u, m * 0.9 + 0.8 * u, 2.3 * u, ink, name, bold);
  if (!tall) ["Product", "Journal", "Pricing"].forEach((word, i) => (out += text(w / 2 - 14 * u + i * 12 * u, m * 0.9 + 0.7 * u, 1.9 * u, ink, word, 'opacity="0.7"')));
  out += rect(w - m - 11 * u, m * 0.9 - 2.2 * u, 11 * u, 4.4 * u, ink, 2.2 * u) + text(w - m - 5.5 * u, m * 0.9 + 0.7 * u, 1.8 * u, ground, "Sign in", middle);
  return out;
}

function headline(x, y, size, ink, lines, extra = bold, family = "DejaVu Sans") {
  return lines.map((line, i) => text(x, y + i * size * 1.06, size, ink, line, `${extra} letter-spacing="${n(-0.02 * size)}"`, family)).join("");
}

const button = ({ u }, x, y, fill, ink, words, r = 3) =>
  rect(x, y, words.length * 1.3 * u + 7 * u, 6 * u, fill, r * u) + text(x + (words.length * 1.3 * u + 7 * u) / 2, y + 3.9 * u, 2.1 * u, ink, words, `${middle} ${bold}`);

const SCENES = {
  aurora(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#070a1c");
    const blobs = [
      ["#5b3df5", 0.62, 0.45, 34, 0],
      ["#16c7ff", 0.82, 0.72, 27, 0.33],
      ["#ff3d9a", 0.45, 0.82, 23, 0.66],
    ];
    blobs.forEach(([colour, x, y, r, s], i) => {
      out += `<defs><radialGradient id="a${i}"><stop offset="0" stop-color="${colour}" stop-opacity="0.95"/><stop offset="0.45" stop-color="${colour}" stop-opacity="0.55"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient></defs>`;
      out += `<ellipse cx="${n(w * x + wave(t, s) * 10 * u)}" cy="${n(h * y + wave(t, s + 0.25) * 7 * u)}" rx="${n((r + 5 * wave(t, s)) * u)}" ry="${n(r * 0.74 * u)}" fill="url(#a${i})"/>`;
    });
    for (let i = 0; i < 7; i++) {
      const y = h * (0.55 + i * 0.05);
      let d = `M0 ${n(y)}`;
      for (let x = 0; x <= 1.001; x += 0.05) d += ` L${n(x * w)} ${n(y + wave(t, x * 1.4 + i * 0.09) * (3 + i) * u)}`;
      out += `<path d="${d}" fill="none" stroke="#dbe6ff" stroke-width="${n(0.18 * u)}" opacity="${n(0.5 - i * 0.055)}"/>`;
    }
    out += nav(c, "#eef1ff", "Northlight", "#16c7ff", "#070a1c");
    const top = tall ? h * 0.2 : h * 0.34;
    out += headline(m, top, (tall ? 7 : 8.6) * u, "#ffffff", ["Signals,", "in daylight"]);
    out += button(c, m, top + (tall ? 13 : 15) * u, "#ffffff", "#070a1c", "Start free");
    return out;
  },

  paper(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#f4efe4") + nav(c, "#1d1a15", "Quire", "#c8452b", "#f4efe4");
    const size = (tall ? 12 : 17) * u;
    for (let row = 0; row < 3; row++) {
      const y = (tall ? h * 0.22 : h * 0.34) + row * size * 1.05;
      const word = ["Margins ", "Folios ", "Galleys "][row];
      const dir = row % 2 ? 1 : -1;
      const span = size * 0.62 * word.length;
      const shift = ((dir * t * span) % span) - span;
      out += text(shift, y, size, row === 1 ? "#c8452b" : "#1d1a15", word.repeat(8), `font-weight="700" xml:space="preserve" textLength="${n(span * 8)}"`, "DejaVu Serif");
    }
    const y = tall ? h * 0.68 : h * 0.83;
    for (let i = 0; i < (tall ? 2 : 3); i++) {
      const x = m + i * (tall ? 24 : 39) * u;
      const cardW = (tall ? 22 : 36) * u;
      out += rect(x, y, cardW, h - y - m * 0.6, "#e7dfce", u) + rect(x + 2 * u, y + 2 * u, cardW * 0.6, 1.6 * u, "#1d1a15") + rect(x + 2 * u, y + 5.4 * u, cardW * 0.8, u, "#8a8272") + circle(x + cardW - 5 * u, y + (h - y) * 0.55, (3 + wave(t, i / 3)) * u, i === 1 ? "#c8452b" : "#1d1a15");
    }
    return out;
  },

  toy(t, c) {
    const { w, h, u, m, tall } = c;
    let out = `<defs><radialGradient id="a" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffd1dd"/><stop offset="0.5" stop-color="#ff5d8f"/><stop offset="1" stop-color="#c2185b"/></radialGradient><radialGradient id="b" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#cfe6ff"/><stop offset="0.5" stop-color="#3d8bff"/><stop offset="1" stop-color="#1747a8"/></radialGradient><radialGradient id="d" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#e2ffd8"/><stop offset="0.5" stop-color="#37c871"/><stop offset="1" stop-color="#0f7a45"/></radialGradient></defs>`;
    out += rect(0, 0, w, h, "#ffd23f") + nav(c, "#3b2300", "Bop Bank", "#ff5d8f", "#ffd23f");
    const floor = h * 0.9;
    const balls = tall ? [["a", 0.3, 9, 0], ["b", 0.72, 12, 0.3], ["d", 0.5, 6, 0.6]] : [["a", 0.62, 11, 0], ["b", 0.82, 15, 0.3], ["d", 0.71, 7, 0.6]];
    for (const [fill, x, r, s] of balls) {
      const jump = Math.abs(wave(t * 2, s)) ;
      const y = floor - r * u - jump * h * 0.3;
      const squash = 1 - 0.22 * Math.max(0, 1 - jump * 4);
      out += `<ellipse cx="${n(w * x)}" cy="${n(floor)}" rx="${n(r * u * (1.1 - jump * 0.5))}" ry="${n(1.6 * u)}" fill="#c99a00" opacity="0.5"/>`;
      out += `<ellipse cx="${n(w * x)}" cy="${n(y + (1 - squash) * r * u)}" rx="${n((r * u) / squash ** 0.5)}" ry="${n(r * u * squash)}" fill="url(#${fill})"/>`;
    }
    const top = tall ? h * 0.2 : h * 0.34;
    out += headline(m, top, (tall ? 7.6 : 9) * u, "#3b2300", ["Money that", "plays nice"]);
    out += button(c, m, top + (tall ? 14 : 15) * u, "#3b2300", "#ffd23f", "Open a jar");
    return out;
  },

  terminal(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#030b06");
    out += rect(m * 0.5, m * 0.5, w - m, h - m, "none", u, 'stroke="#1c6b3a" stroke-width="2"');
    out += text(m, m * 1.3, 2.2 * u, "#48f08a", "relay ~ deploy", bold, "DejaVu Sans Mono");
    const lines = ["$ relay push --all", "  resolving 214 modules", "  compiling edge worker", "  tests  318 passed", "  uploading 4.2 MB", "  routing 12 regions", "  healthy  12 / 12", "$ relay watch", "  p95 41 ms  errors 0"];
    const size = (tall ? 2.6 : 2.3) * u;
    const count = lines.length;
    const lineH = size * 1.9;
    const scroll = t * count;
    for (let i = 0; i < count; i++) {
      const at = (i - scroll + count) % count;
      const y = h * 0.5 + at * lineH - (tall ? 8 * u : 4 * u);
      if (y > h - m || y < h * 0.3) continue;
      out += text(m, y, size, i % 3 === 0 ? "#d9ffe8" : "#48f08a", lines[i], `xml:space="preserve" opacity="${n(Math.min(1, (y - h * 0.3) / (8 * u)))}"`, "DejaVu Sans Mono");
    }
    const big = (tall ? 9 : 12) * u;
    out += text(m, h * (tall ? 0.18 : 0.29), big, "#48f08a", "SHIP IT" + (t * 4 % 1 < 0.5 ? "_" : ""), bold, "DejaVu Sans Mono");
    if (!tall) for (let i = 0; i < 36; i++) out += rect(w * 0.6 + i * 1.3 * u, h * 0.8 - (8 + 7 * wave(t, i * 0.11) + 3 * wave(t * 2, i * 0.23)) * u, 0.7 * u, (8 + 7 * wave(t, i * 0.11) + 3 * wave(t * 2, i * 0.23)) * u, "#48f08a");
    return out;
  },

  motorsport(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#c4161c");
    for (let i = -3; i < 12; i++) {
      const x = i * 16 * u + t * 32 * u;
      out += `<path d="M${n(x)} 0 L${n(x + 6 * u)} 0 L${n(x - h * 0.45 + 6 * u)} ${n(h)} L${n(x - h * 0.45)} ${n(h)} Z" fill="${i % 2 ? "#9d0d13" : "#de2a22"}"/>`;
    }
    out += `<path d="M0 ${n(h * 0.62)} L${n(w)} ${n(h * 0.44)} L${n(w)} ${n(h)} L0 ${n(h)} Z" fill="#0d0d10"/>`;
    for (let i = 0; i < 14; i++) {
      const x = ((i * 13 * u + t * 130 * u) % (w + 30 * u)) - 20 * u;
      out += rect(x, h * 0.7 + (i % 5) * 4.4 * u, 14 * u, 0.5 * u, i % 3 ? "#ffffff" : "#ffd400", 0.25 * u, `opacity="${n(0.35 + (i % 3) * 0.2)}"`);
    }
    out += nav(c, "#ffffff", "APEX//GP", "#ffd400", "#c4161c");
    const y = tall ? h * 0.24 : h * 0.34;
    out += headline(m, y, (tall ? 10 : 13) * u, "#ffffff", ["FLAT", "OUT"], 'font-weight="700" font-style="italic"');
    out += text(w - m, h * (tall ? 0.95 : 0.93), (tall ? 9 : 11) * u, "#ffd400", `1:${String(14 + Math.floor(t * 6)).padStart(2, "0")}.${String(Math.floor((t * 997) % 1000)).padStart(3, "0")}`, `text-anchor="end" font-weight="700" font-style="italic"`);
    return out;
  },

  comic(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#39d5f5");
    const cx = w * (tall ? 0.5 : 0.7);
    const cy = h * (tall ? 0.68 : 0.54);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + (t * TAU) / 18 * 2;
      out += `<path d="M${n(cx)} ${n(cy)} L${n(cx + Math.cos(a) * w)} ${n(cy + Math.sin(a) * w)} L${n(cx + Math.cos(a + 0.14) * w)} ${n(cy + Math.sin(a + 0.14) * w)} Z" fill="#ffe94a"/>`;
    }
    for (let y = 0; y < h * 0.45; y += 3.2 * u) for (let x = (y / u) % 6.4 ? 1.6 * u : 0; x < w; x += 3.2 * u) out += circle(x, y, 0.9 * u * (1 - y / (h * 0.45)), "#1479c9");
    let star = "";
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      const r = (i % 2 ? 13 : 21) * u * (1 + 0.06 * wave(t * 3));
      star += `${i ? "L" : "M"}${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
    }
    out += `<path d="${star}Z" fill="#ff3d7f" stroke="#111" stroke-width="${n(0.8 * u)}"/>`;
    out += `<g transform="rotate(${n(-7 + 3 * wave(t * 2))} ${n(cx)} ${n(cy)})">${text(cx, cy + 3.4 * u, 10 * u, "#fff", "POW!", `${middle} ${bold} stroke="#111" stroke-width="${n(0.7 * u)}"`)}</g>`;
    out += nav(c, "#111111", "INKWELL", "#ff3d7f", "#39d5f5");
    const top = tall ? h * 0.16 : h * 0.3;
    out += rect(m - u, top - 8 * u, (tall ? 44 : 50) * u, (tall ? 20 : 24) * u, "#fff", 0, `stroke="#111" stroke-width="${n(0.8 * u)}"`);
    out += headline(m + u, top, (tall ? 6 : 7) * u, "#111111", ["Issue 7 is", "out now!"]);
    return out;
  },

  brutal(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#b8ff3d") + nav(c, "#0b0b0b", "BLOCKWORK", "#0b0b0b", "#b8ff3d");
    const stroke = `stroke="#0b0b0b" stroke-width="${n(0.7 * u)}"`;
    const fills = ["#ff6ad5", "#ffffff", "#7a5cff", "#ffb000", "#ffffff", "#3de0ff"];
    const cols = tall ? 2 : 3;
    const cardW = tall ? 22 * u : 24 * u;
    const startX = tall ? m : w - m - cols * (cardW + 2 * u);
    const startY = tall ? h * 0.46 : h * 0.22;
    for (let i = 0; i < 6; i++) {
      const x = startX + (i % cols) * (cardW + 2 * u);
      const y = startY + Math.floor(i / cols) * 19 * u;
      const lift = Math.max(0, wave(t, -i / 6)) ** 3 * 2.4 * u;
      out += rect(x + 1.2 * u, y + 1.2 * u, cardW, 17 * u, "#0b0b0b") + rect(x - lift + 1.2 * u * 0, y - lift, cardW, 17 * u, fills[i], 0, stroke);
      out += rect(x - lift + 2 * u, y - lift + 2 * u, cardW * 0.55, 2 * u, "#0b0b0b") + circle(x - lift + cardW - 5 * u, y - lift + 12 * u, 2.8 * u, "#0b0b0b");
    }
    const top = tall ? h * 0.18 : h * 0.38;
    out += headline(m, top, (tall ? 7.4 : 9.4) * u, "#0b0b0b", ["Stack it", "loud."]);
    out += rect(m + u, top + 16 * u, 20 * u, 6.4 * u, "#0b0b0b") + rect(m, top + 15 * u, 20 * u, 6.4 * u, "#fff", 0, stroke) + text(m + 10 * u, top + 19.2 * u, 2.2 * u, "#0b0b0b", "GET STARTED", `${middle} ${bold}`);
    return out;
  },

  glass(t, c) {
    const { w, h, u, m, tall } = c;
    let out = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a1c71"/><stop offset="0.55" stop-color="#b0467f"/><stop offset="1" stop-color="#ffa35c"/></linearGradient></defs>`;
    out += rect(0, 0, w, h, "url(#g)");
    out += circle(w * 0.75 + wave(t) * 8 * u, h * 0.35 + wave(t, 0.25) * 8 * u, 17 * u, "#ffd36b") + circle(w * 0.55 + wave(t, 0.5) * 9 * u, h * 0.75, 12 * u, "#3ee6ff");
    const panes = tall ? [[0.1, 0.45, 0.8, 0.22, 0], [0.16, 0.7, 0.72, 0.2, 0.4]] : [[0.5, 0.26, 0.34, 0.4, 0], [0.64, 0.5, 0.29, 0.36, 0.45]];
    for (const [x, y, pw, ph, s] of panes) {
      const dy = wave(t, s) * 2.5 * u;
      out += rect(w * x, h * y + dy, w * pw, h * ph, "rgba(255,255,255,0.17)", 3 * u, `stroke="rgba(255,255,255,0.6)" stroke-width="${n(0.25 * u)}"`);
      out += rect(w * x + 3 * u, h * y + dy + 3 * u, w * pw * 0.45, 1.8 * u, "#fff", 0.9 * u) + rect(w * x + 3 * u, h * y + dy + 7 * u, w * pw * 0.65, 1.2 * u, "rgba(255,255,255,0.55)", 0.6 * u);
    }
    out += nav(c, "#ffffff", "Prism", "#ffffff", "#5b2a75");
    const top = tall ? h * 0.22 : h * 0.4;
    out += headline(m, top, (tall ? 7 : 8.6) * u, "#fff", ["See through", "your week"]);
    out += button(c, m, top + (tall ? 13 : 14) * u, "#fff", "#3a1c71", "Try Prism");
    return out;
  },

  nature(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#0f2a1d");
    const cx = w * (tall ? 0.5 : 0.7);
    const cy = h * (tall ? 0.68 : 0.55);
    for (let i = 14; i > 0; i--) {
      const phase = (i + t * 2) / 14;
      let d = "";
      for (let k = 0; k <= 72; k++) {
        const a = (k / 72) * TAU;
        const r = i * 2.6 * u * (1 + 0.09 * Math.sin(a * 5 + phase * TAU) + 0.05 * Math.sin(a * 9 - t * TAU));
        d += `${k ? "L" : "M"}${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
      }
      out += `<path d="${d}Z" fill="none" stroke="${i % 3 === 0 ? "#f2c14e" : "#7fd18b"}" stroke-width="${n(0.35 * u)}" opacity="${n(1 - i / 18)}"/>`;
    }
    out += nav(c, "#e9f5e4", "Mossfield", "#7fd18b", "#0f2a1d");
    const top = tall ? h * 0.2 : h * 0.38;
    out += headline(m, top, (tall ? 6.6 : 8) * u, "#e9f5e4", ["Grow slow,", "stay rooted"], "", "DejaVu Serif");
    out += button(c, m, top + (tall ? 12 : 14) * u, "#f2c14e", "#0f2a1d", "Visit");
    return out;
  },

  luxury(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#e8e1d5") + nav(c, "#2b251d", "MAISON ORE", "#a98b54", "#e8e1d5");
    const cx = w * (tall ? 0.5 : 0.68);
    const cy = h * (tall ? 0.62 : 0.55);
    out += rect(cx - 17 * u, cy - 25 * u, 34 * u, 50 * u, "#d8cdba", 17 * u);
    for (let i = 0; i < 9; i++) {
      const turn = t * 180 + i * 20;
      out += `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(13 * u)}" ry="${n(Math.max(0.4, Math.abs(Math.cos(((turn) * Math.PI) / 180))) * 13 * u)}" transform="rotate(${n(i * 20)} ${n(cx)} ${n(cy)})" fill="none" stroke="#8d6e38" stroke-width="${n(0.16 * u)}"/>`;
    }
    out += circle(cx, cy, 2.4 * u, "#2b251d");
    const top = tall ? h * 0.18 : h * 0.44;
    out += headline(m, top, (tall ? 5.6 : 6.6) * u, "#2b251d", ["Objects,", "quietly made"], "", "DejaVu Serif");
    out += rect(m, top + 12 * u, 18 * u, 0.25 * u, "#2b251d") + text(m, top + 16.5 * u, 2 * u, "#2b251d", "THE AUTUMN ROOM", 'letter-spacing="3"');
    return out;
  },

  precision(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#0a0b0d");
    for (let x = 0; x < w; x += 6 * u) out += rect(x, 0, 1, h, "#17191d");
    for (let y = 0; y < h; y += 6 * u) out += rect(0, y, w, 1, "#17191d");
    out += nav(c, "#e8eaee", "Vector", "#7aa2ff", "#0a0b0d");
    const top = tall ? h * 0.16 : h * 0.26;
    out += headline(m, top, (tall ? 5.8 : 6.6) * u, "#f2f4f8", ["Plan the work.", "Ship the week."]);
    const bx = m;
    const by = tall ? h * 0.34 : h * 0.47;
    const bw = w - 2 * m;
    out += rect(bx, by, bw, h - by - m, "#101216", 1.5 * u, 'stroke="#262a31" stroke-width="1.5"');
    const rows = tall ? 9 : 5;
    for (let i = 0; i < rows; i++) {
      const y = by + 4 * u + i * (tall ? 5.4 : 5) * u;
      const len = (0.25 + 0.5 * ((i * 37) % 10) / 10 + 0.12 * wave(t, i / rows)) * (bw - 8 * u);
      out += circle(bx + 3 * u, y + 0.8 * u, 0.9 * u, i % 3 === 0 ? "#7aa2ff" : "#3a3f48") + rect(bx + 6 * u, y, len, 1.6 * u, i % 3 === 0 ? "#7aa2ff" : "#2c3038", 0.8 * u);
    }
    const sweep = bx + ((t * bw) % bw);
    out += rect(sweep, by, 0.35 * u, h - by - m, "#c9d8ff", 0, 'opacity="0.8"');
    return out;
  },

  desktop(t, c) {
    const { w, h, u, m, tall } = c;
    let out = rect(0, 0, w, h, "#0f7c82");
    const win = (x, y, ww, wh, title, body) => {
      let s = rect(x + u, y + u, ww, wh, "#07454a") + rect(x, y, ww, wh, "#d9d9d9", 0, 'stroke="#222" stroke-width="2"');
      s += rect(x + 0.6 * u, y + 0.6 * u, ww - 1.2 * u, 4 * u, "#17308f") + text(x + 2 * u, y + 3.4 * u, 2 * u, "#fff", title, bold) + rect(x + ww - 4 * u, y + 1.2 * u, 2.8 * u, 2.8 * u, "#d9d9d9");
      return s + body(x + 2 * u, y + 7 * u, ww - 4 * u, wh - 9 * u);
    };
    for (let i = 0; i < 4; i++) out += rect(m, m + i * 11 * u, 6 * u, 5 * u, "#f4d35e", 0.4 * u) + text(m + 3 * u, m + i * 11 * u + 8 * u, 1.7 * u, "#fff", ["Files", "Mail", "Paint", "Music"][i], middle);
    out += win(w * (tall ? 0.22 : 0.18) + wave(t) * 4 * u, h * 0.14 + wave(t, 0.25) * 3 * u, (tall ? 38 : 52) * u, 36 * u, "welcome.txt", (x, y, ww) => [0, 1, 2, 3, 4].map((i) => rect(x, y + i * 4 * u, ww * (0.9 - (i % 3) * 0.2), 1.4 * u, "#222")).join("") + rect(x, y + 21 * u, 15 * u, 5 * u, "#c0c0c0", 0, 'stroke="#222" stroke-width="2"') + text(x + 7.5 * u, y + 24.4 * u, 2 * u, "#222", "OK", middle));
    out += win(w * (tall ? 0.1 : 0.52) + wave(t, 0.5) * 5 * u, h * (tall ? 0.52 : 0.4) + wave(t, 0.75) * 4 * u, (tall ? 42 : 50) * u, 34 * u, "scope", (x, y, ww, wh) => rect(x, y, ww, wh, "#05120a") + [...Array(24)].map((_, i) => rect(x + (i * ww) / 24 + 2, y + wh - (0.15 + 0.7 * Math.abs(wave(t, i * 0.07))) * wh, ww / 24 - 4, (0.15 + 0.7 * Math.abs(wave(t, i * 0.07))) * wh, "#4cf08a")).join(""));
    out += rect(0, h - 6 * u, w, 6 * u, "#d9d9d9", 0, 'stroke="#222" stroke-width="2"') + rect(u, h - 5 * u, 11 * u, 4 * u, "#c0c0c0", 0, 'stroke="#222" stroke-width="2"') + text(6.5 * u, h - 2.2 * u, 2 * u, "#222", "Start", `${middle} ${bold}`);
    return out;
  },

  hardware(t, c) {
    const { w, h, u, m, tall } = c;
    let out = `<defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f2ee"/><stop offset="1" stop-color="#a9a6a0"/></linearGradient></defs>`;
    out += rect(0, 0, w, h, "#c9c6c0") + nav(c, "#1b1b1b", "OP-4", "#ff5a1f", "#c9c6c0");
    const knob = (x, y, r, turn, cap) => {
      let s = circle(x, y + 1.4 * u, r * 1.05, "#8f8c86") + circle(x, y, r, "url(#k)") + circle(x, y, r * 0.66, cap);
      const a = turn * TAU - Math.PI / 2;
      s += `<path d="M${n(x)} ${n(y)} L${n(x + Math.cos(a) * r * 0.62)} ${n(y + Math.sin(a) * r * 0.62)}" stroke="#fff" stroke-width="${n(0.9 * u)}" stroke-linecap="round"/>`;
      return s;
    };
    const set = tall ? [[0.27, 0.56], [0.73, 0.56], [0.27, 0.78], [0.73, 0.78]] : [[0.56, 0.62], [0.73, 0.62], [0.9, 0.62], [0.56, 0.86]];
    const caps = ["#ff5a1f", "#1b1b1b", "#1f6bff", "#f2f2f2"];
    set.forEach(([x, y], i) => (out += knob(w * x, h * y, (tall ? 9 : 7.6) * u, 0.35 * wave(t, i / 4) + i * 0.13, caps[i])));
    const sx = tall ? m : w * 0.52;
    const sy = tall ? h * 0.24 : h * 0.18;
    const sw = tall ? w - 2 * m : w * 0.42;
    out += rect(sx, sy, sw, (tall ? 24 : 22) * u, "#101010", 1.5 * u);
    let d = "";
    for (let i = 0; i <= 80; i++) d += `${i ? "L" : "M"}${n(sx + 2 * u + (i / 80) * (sw - 4 * u))} ${n(sy + (tall ? 12 : 11) * u + Math.sin(i * 0.35 + t * TAU * 2) * Math.sin((i / 80) * Math.PI) * 7 * u)}`;
    out += `<path d="${d}" fill="none" stroke="#ff5a1f" stroke-width="${n(0.6 * u)}"/>`;
    if (!tall) out += headline(m, h * 0.4, 8 * u, "#1b1b1b", ["Twist the", "sound."]) + button(c, m, h * 0.4 + 14 * u, "#1b1b1b", "#fff", "Pre-order", 0.8);
    else out += headline(m, h * 0.17, 6 * u, "#1b1b1b", ["Twist the sound."]);
    return out;
  },

  playground(t, c) {
    const { w, h, u, m, tall } = c;
    const colours = ["#ff4d4d", "#ffb703", "#06d6a0", "#118ab2", "#8338ec", "#ff70a6"];
    let out = rect(0, 0, w, h, "#fff8ef");
    const cols = tall ? 3 : 5;
    const cell = tall ? w / cols : w / 8;
    const rows = tall ? 5 : 4;
    const ox = tall ? 0 : w - cols * cell;
    const oy = tall ? h - rows * cell : h - rows * cell;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = x + y * cols;
        const colour = colours[(i * 5 + y) % colours.length];
        const turn = Math.min(1, Math.max(0, (((t + (x + y) * 0.07) % 1) - 0.2) * 3));
        const angle = turn * 90;
        const cx = ox + x * cell + cell / 2;
        const cy = oy + y * cell + cell / 2;
        const s = cell * 0.98;
        out += `<g transform="rotate(${n(angle)} ${n(cx)} ${n(cy)})">`;
        out += rect(cx - s / 2, cy - s / 2, s, s, colour);
        if (i % 3 === 0) out += circle(cx, cy, s * 0.32, colours[(i + 2) % colours.length]);
        else if (i % 3 === 1) out += `<path d="M${n(cx - s / 2)} ${n(cy - s / 2)} A ${n(s)} ${n(s)} 0 0 1 ${n(cx + s / 2)} ${n(cy + s / 2)} L ${n(cx - s / 2)} ${n(cy + s / 2)} Z" fill="${colours[(i + 3) % colours.length]}"/>`;
        else out += rect(cx - s * 0.25, cy - s * 0.25, s * 0.5, s * 0.5, "#fff8ef", s * 0.25);
        out += "</g>";
      }
    }
    out += nav(c, "#22190f", "Huddle", "#8338ec", "#fff8ef");
    const top = tall ? h * 0.17 : h * 0.34;
    out += headline(m, top, (tall ? 6.8 : 8.4) * u, "#22190f", ["Make room", "for colour"]);
    out += button(c, m, top + (tall ? 12 : 14) * u, "#ff4d4d", "#fff", "Join in");
    return out;
  },

  stage(t, c) {
    const { w, h, u, m, tall } = c;
    const cx = w * (tall ? 0.5 : 0.66);
    const cy = h * (tall ? 0.6 : 0.52);
    const lx = 0.5 + 0.28 * wave(t);
    let out = `<defs><radialGradient id="o" cx="${n(lx)}" cy="0.28" r="0.75"><stop offset="0" stop-color="#ffe9c9"/><stop offset="0.28" stop-color="#ff9b42"/><stop offset="0.68" stop-color="#8a2f12"/><stop offset="1" stop-color="#1c0b06"/></radialGradient><radialGradient id="p" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff8a3a" stop-opacity="0.55"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient></defs>`;
    out += rect(0, 0, w, h, "#0d0a09");
    out += `<ellipse cx="${n(cx)}" cy="${n(cy + 21 * u)}" rx="${n(30 * u)}" ry="${n(7 * u)}" fill="url(#p)"/>`;
    const r = 17 * u;
    out += circle(cx, cy + wave(t, 0.25) * 1.6 * u, r, "url(#o)");
    for (let i = 0; i < 2; i++) out += `<ellipse cx="${n(cx)}" cy="${n(cy + wave(t, 0.25) * 1.6 * u)}" rx="${n(r * (1.45 + i * 0.25))}" ry="${n(r * (0.32 + i * 0.06))}" transform="rotate(${n(-14 + 6 * wave(t, i * 0.5))} ${n(cx)} ${n(cy)})" fill="none" stroke="#ffd2a3" stroke-width="${n(0.2 * u)}" opacity="${n(0.7 - i * 0.3)}"/>`;
    out += nav(c, "#f6ede4", "Lumen One", "#ff9b42", "#0d0a09");
    const top = tall ? h * 0.19 : h * 0.42;
    out += headline(m, top, (tall ? 7 : 8) * u, "#f6ede4", ["A lamp that", "follows you"]);
    out += button(c, m, top + (tall ? 13 : 14) * u, "#ff9b42", "#1c0b06", "Choose finish");
    return out;
  },
};

function run(slug, view) {
  const [w, h, ...rates] = VIEWS[view];
  const [rate, buffer] = (view === "desktop" && FINER[slug]) || rates;
  const c = measures(w, h);
  const draw = (frame) =>
    sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${SCENES[slug](frame / (FPS * SECONDS), c)}</svg>`))
      .removeAlpha()
      .raw()
      .toBuffer();
  return new Promise((resolve, reject) => {
    const encoder = spawn(
      ffmpeg,
      ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${h}`, "-r", `${FPS}`, "-i", "-",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1",
        "-c:v", "libx264", "-preset", "veryslow", "-crf", "26", "-x264-params", "aq-mode=3:aq-strength=1.1", "-maxrate", rate, "-bufsize", buffer, "-g", `${FPS * SECONDS}`,
        "-an", "-movflags", "+faststart", `${OUT}${slug}-${view}.mp4`],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    encoder.on("error", reject);
    encoder.on("close", (code) => (code ? reject(new Error(`ffmpeg ${code} for ${slug} ${view}`)) : resolve()));
    (async () => {
      for (let first = 0; first < FPS * SECONDS; first += AT_ONCE) {
        const batch = await Promise.all(Array.from({ length: AT_ONCE }, (_, i) => draw(first + i)));
        if (first === 0) await sharp(batch[0], { raw: { width: w, height: h, channels: 3 } }).avif({ quality: 46 }).toFile(`${OUT}${slug}-${view}.avif`);
        for (const pixels of batch) if (!encoder.stdin.write(pixels)) await new Promise((go) => encoder.stdin.once("drain", go));
      }
      encoder.stdin.end();
    })().catch(reject);
  });
}

mkdirSync(OUT, { recursive: true });
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENES);
for (const slug of slugs) {
  for (const view of Object.keys(VIEWS)) await run(slug, view);
  console.log(slug);
}
