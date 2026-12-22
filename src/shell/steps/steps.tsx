// How Rupa works, in three steps (PRD, FR-25), under the rail, sewn together by a thread
// (DESIGN.md, Seam). The words and the finished drawings are in the page as it arrives.
import { AlterDrawing, TakeDrawing, TryDrawing } from "./drawings";
import { Seam } from "./seam";

const STEPS = [
  {
    title: "Try it on",
    text: "Open a theme from the rail and see it worn: a landing page and a working app, at laptop and phone width.",
    Drawing: TryDrawing,
  },
  {
    title: "Alter it",
    text: "Accent, base tone, type, corners, density, motion. A change shows at once. What would spoil a theme is sewn shut, and says why.",
    Drawing: AlterDrawing,
  },
  {
    title: "Take the pattern",
    text: "Copy the prompt into your coding agent. It carries every value and rule, so what gets built is what you saw.",
    Drawing: TakeDrawing,
  },
];

export function Steps() {
  return (
    <section className="steps" aria-labelledby="steps-title">
      <h2 id="steps-title" className="type-title">
        How it works
      </h2>
      <ol className="steps-list">
        {STEPS.map(({ title, text, Drawing }, i) => (
          <li key={title} className="step">
            <div className="step-drawing">
              <Drawing />
            </div>
            <div className="step-words">
              <p className="type-measure" aria-hidden="true">
                0{i + 1}
              </p>
              <h3 className="type-heading">{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Seam />
    </section>
  );
}
