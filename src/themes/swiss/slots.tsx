// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // A red square beside the name.
  brand: <span className="square" />,
  // The three plain shapes, small at the foot of the menu and large where a list is empty.
  navFoot: (
    <span className="shapes">
      <i />
      <i />
      <i />
    </span>
  ),
  empty: (
    <span className="shapes">
      <i />
      <i />
      <i />
    </span>
  ),
};
