// One line grows down the page. It is drawn in an SVG laid over the page, through every element
// marked [data-vine]; the stylesheet places those, so each width of screen has its own route.
// The line is drawn as far as the visitor has come and never draws back. Leaves open along it, a
// flower opens at every [data-vine="flower"] it reaches, the one nearest the middle of the screen
// widest, and at every [data-vine="curl"] it throws a curl to the side. The SVG takes no pointer
// and adds no scroll. On a screen of work, the two series of a chart are grown round, as stems are.
// Call start(document.body) once the page is drawn; it returns stop().

// Each flower: how many petals it has, and one petal, drawn upwards from the heart.
const FLOWERS = {
  lilac: [5, "M0 0C-11 -8 -15 -23 0 -27C15 -23 11 -8 0 0Z"],
  iris: [3, "M0 0C-5 -11 -21 -19 -11 -33C-4 -42 9 -38 11 -29C16 -16 5 -11 0 0Z"],
  tuberose: [6, "M0 0C-7 -10 -8 -23 0 -37C8 -23 7 -10 0 0Z"],
  honeysuckle: [7, "M0 0C-1 -12 -11 -27 -2 -33C5 -37 11 -27 6 -21C3 -26 -3 -21 1 -12Z"],
};
const LEAF = "M0 0C9 -15 31 -16 46 0C31 11 12 12 0 0ZM3 0Q20 -4 38 -1";
// A side shoot that curls into the empty room above a heading.
const CURL = "M0 0C24 12 52 -18 92 -15C124 -12 128 17 106 22C90 25 80 10 90 3C98 -2 108 6 102 12";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const page = root.querySelector(".landing");
  const svg = page?.querySelector(".vine");
  const make = (name, attributes, parent) => {
    const node = parent.appendChild(document.createElementNS("http://www.w3.org/2000/svg", name));
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };

  let stem, total, samples, growing, frame;
  let reach = 0; // how much of the line has grown, from 0 to 1
  let parts = []; // leaves and flowers, each with how far along the line it sits
  let blooms = [];

  // An S from mark to mark. At each mark the line leans to one side, then to the other, and it
  // leaves a mark as it came into it, so that it never bends sharply. It leans less where the
  // next mark is straight above or below, to keep clear of what is beside it.
  function route(points, width) {
    const rise = (i) => (points[i] && points[i - 1] ? points[i][1] - points[i - 1][1] : 0);
    const upright = (i) => points[i] && points[i - 1] && Math.abs(points[i][0] - points[i - 1][0]) < 40;
    const slopes = points.map((_, i) => {
      const room = width < 768 ? width * 0.02 : upright(i) || upright(i + 1) ? 24 : width * 0.09;
      return (i % 2 ? 1 : -1) * Math.min(0.8, (2 * room) / Math.max(1, rise(i), rise(i + 1)));
    });
    const within = (value) => Math.min(width - 4, Math.max(4, value));
    return points.reduce((path, [x, y], i) => {
      if (!i) return `M${x} ${y}`;
      const [[px, py], half] = [points[i - 1], rise(i) / 2];
      return `${path}C${within(px + slopes[i - 1] * half)} ${py + half} ${within(x - slopes[i] * half)} ${y - half} ${x} ${y}`;
    }, "");
  }

  function draw() {
    svg.replaceChildren();
    const box = page.getBoundingClientRect();
    // Where the marks stand, from the top down: those the line goes through, or those of its curls.
    const placed = (curl) =>
      [...page.querySelectorAll("[data-vine]")]
        .filter((mark) => (mark.dataset.vine === "curl") === curl && mark.getClientRects().length)
        .map((mark) => {
          const at = mark.getBoundingClientRect();
          return [at.left - box.left + at.width / 2, at.top - box.top + at.height / 2, mark];
        })
        .sort((a, b) => a[1] - b[1]);
    const points = placed(false);
    if (points.length < 2) return;
    stem = make("path", { class: "stem", d: route(points, box.width) }, svg);
    total = stem.getTotalLength();
    samples = Array.from({ length: 241 }, (_, i) => stem.getPointAtLength((total * i) / 240).y);
    const along = (y) => Math.max(0, samples.findIndex((sample) => sample >= y - 1)) / 240;

    parts = [];
    for (let at = 160, side = 1; at < total - 80; at += 250, side = -side) {
      const [a, b] = [stem.getPointAtLength(at), stem.getPointAtLength(at + 2)];
      const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + side * 48;
      const leaf = make("g", { transform: `translate(${a.x} ${a.y}) rotate(${turn})` }, svg);
      make("path", { class: "leaf", d: LEAF }, leaf);
      parts.push({ node: leaf, at: at / total });
    }
    for (const [, y] of placed(true)) {
      const from = stem.getPointAtLength(total * along(y));
      const turn = from.x < box.width / 2 ? "" : " scale(-1 1)"; // towards the wider side
      const shoot = make("g", { transform: `translate(${from.x} ${from.y})${turn}` }, svg);
      make("path", { class: "curl", d: CURL }, shoot);
      parts.push({ node: shoot, at: along(y) });
    }
    blooms = points
      .filter(([, , mark]) => mark.dataset.vine === "flower")
      .map(([x, y, mark]) => {
        const flower = make("g", { class: "flower", "data-flower": mark.dataset.flower, transform: `translate(${x} ${y})` }, svg);
        const [count, petal] = FLOWERS[mark.dataset.flower];
        for (let i = 0; i < count; i++) make("path", { class: "petal", d: petal, transform: `rotate(${(i * 360) / count})` }, flower);
        make("circle", { class: "heart", r: 6 }, flower);
        return { node: flower, at: along(y), y };
      });
    parts.push(...blooms);
    stem.style.strokeDasharray = `${total}`;
    stem.style.strokeDashoffset = `${total * (1 - reach)}`;
  }

  function grow() {
    frame = 0;
    if (!stem) return;
    const top = page.getBoundingClientRect().top;
    const ended = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const line = window.innerHeight * 0.78 - top;
    const far = calm.matches || ended ? 1 : Math.max(0, samples.findLastIndex((y) => y <= line)) / 240;
    reach = Math.max(reach, far);
    stem.style.strokeDashoffset = `${total * (1 - reach)}`;
    for (const part of parts) part.node.toggleAttribute("data-open", part.at <= reach);
    const middle = window.innerHeight / 2 - top;
    const near = blooms.filter((bloom) => bloom.at <= reach).sort((a, b) => Math.abs(a.y - middle) - Math.abs(b.y - middle))[0];
    for (const bloom of blooms) bloom.node.toggleAttribute("data-here", bloom === near && !calm.matches);
  }
  const soon = () => (frame ||= requestAnimationFrame(grow));

  // Redrawn whenever the page changes its size: a turned phone, a typeface that arrives.
  if (svg) {
    let drawn = false;
    growing = new ResizeObserver(() => {
      draw();
      if (drawn) grow();
      else soon(); // the first time it grows from nothing
      drawn = true;
    });
    growing.observe(page);
    window.addEventListener("scroll", soon, { passive: true, signal: stop.signal });
    calm.addEventListener("change", soon, { signal: stop.signal });
  }

  // A chart's series of straight strokes, bent into one flowing line each.
  const lines = [...root.querySelectorAll(".chart-line")].map((line) => {
    const straight = line.getAttribute("d");
    const points = straight.match(/[\d.]+ [\d.]+/g).map((pair) => pair.split(" ").map(Number));
    const flowing = points.map(([x, y], i) => {
      if (!i) return `M${x} ${y}`;
      const [px, py] = points[i - 1];
      return `C${(px + x) / 2} ${py} ${(px + x) / 2} ${y} ${x} ${y}`;
    });
    line.setAttribute("d", flowing.join(""));
    return [line, straight];
  });

  return () => {
    stop.abort();
    growing?.disconnect();
    cancelAnimationFrame(frame);
    svg?.replaceChildren();
    for (const [line, straight] of lines) line.setAttribute("d", straight);
  };
}
