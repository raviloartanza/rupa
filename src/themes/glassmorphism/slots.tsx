// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
import { Animals, Creature } from "./sea";

export const slots = {
  // The water the whole desk floats in, and what swims behind its glass.
  backdrop: (
    <>
      <Animals />
      <Creature kind="jelly" glow="a" at="d1" />
      <Creature kind="jelly" glow="b" at="d2" />
      <Creature kind="comb" glow="c" at="d3" />
      <Creature kind="fish" glow="d" at="d4" />
      <Creature kind="jelly" glow="d" at="d5" />
    </>
  ),
  brand: <Creature kind="jelly" glow="a" at="mini" />,
  navFoot: <span className="bubbles" />,
  header: <span className="bubbles" />,
  empty: <Creature kind="comb" glow="c" at="adrift" />,
  dialog: <span className="bubbles" />,
};
