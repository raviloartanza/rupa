// The name and kinds under a panel, as text of the page over the drawing. The canvas is
// hidden from assistive technology, which reads the owner's list of links instead.

import styles from "./canvas.module.css";
import { underneath, type Quad } from "./projection";
import type { CanvasPanel } from "./types";

/** `pencil` is the drawing that marks a changed theme, copied beside its name. */
export function createLabel(parent: HTMLElement, pencil: Element) {
  const element = document.createElement("div");
  element.className = styles.label;
  const title = document.createElement("span");
  title.className = styles.title;
  const name = document.createElement("span");
  name.className = styles.name;
  const mark = document.createElement("span");
  mark.className = styles.mark;
  mark.append(pencil.cloneNode(true));
  const kinds = document.createElement("span");
  kinds.className = styles.kinds;
  title.append(name, mark);
  element.append(title, kinds);
  parent.append(element);
  let shown: CanvasPanel | null = null;

  return {
    element,
    /** Stands the label under a slab; none hides it. */
    show(panel: CanvasPanel | null, quad?: Quad, window_?: { width: number; height: number }) {
      if (!panel || !quad || !window_) {
        delete element.dataset.shown;
        return;
      }
      if (shown !== panel) {
        shown = panel;
        name.textContent = panel.name;
        mark.hidden = !panel.changed;
        kinds.textContent = panel.kinds.join(" · ");
        element.dataset.slug = panel.slug;
      }
      const { x, y, width } = underneath(quad, window_);
      element.style.width = `${width}px`;
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      element.dataset.shown = "";
    },
  };
}
