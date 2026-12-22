// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // The end of the task bar keeps the time.
  navFoot: (
    <time className="clock" data-clock>
      14:02
    </time>
  ),
  // The empty state is a folder with nothing in it.
  empty: <div className="empty-folder" />,
};
