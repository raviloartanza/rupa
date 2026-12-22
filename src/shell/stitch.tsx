// The running stitch (DESIGN.md, Effects): around what has focus, under what is
// selected. It is drawn inside the element it holds, which gives it its place; the
// styles that sew it are in shell.css.

export function Stitch({ under = false }: { under?: boolean }) {
  return (
    <span className={under ? "stitch stitch-under" : "stitch stitch-around"} aria-hidden="true">
      <svg focusable="false">
        {under ? <line x1="0" x2="100%" y1="50%" y2="50%" /> : <rect width="100%" height="100%" rx="2" />}
      </svg>
    </span>
  );
}
