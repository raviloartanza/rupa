// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // A block cursor before the name, as at a prompt.
  brand: <span className="caret" />,
  // The end of the status line keeps the time.
  navFoot: (
    <time className="clock" data-clock>
      14:02
    </time>
  ),
  // An empty list is the answer a shell gives: drawn in plain characters, which every face has.
  empty: <pre className="nothing">{"$ ls returns/\ntotal 0\n$ _"}</pre>,
  // The dialog says which command opened it.
  dialog: <p className="prompt">new --interactive</p>,
};
