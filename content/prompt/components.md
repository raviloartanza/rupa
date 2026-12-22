Use the stylesheet closing this section as it is, or carry every rule into the project's way of styling. A part not listed takes the materials of its nearest neighbour.

How the application screen behaves, in your content's own terms:

- The header's accent button opens the dialog. Saving checks what is required (the error under its field, focus on the field), closes, puts the new row first, and says so in the toast. Cancel, Close, Escape, and a press outside the box close it unsaved.
- The toast stays eight seconds, or until it is dismissed.
- Of the three tabs, the first two show the one table, first whole, then only what is unfinished. The third has a list of its own, shown here as the empty state, whose button leads back to the first.
- Search narrows the rows while it is typed. When nothing matches, the body holds one `tr.row-none`: a single cell across the table that repeats what was searched.
- A column's button sorts by it, and turns the order when pressed again. Ticking rows shows the selection bar above the table.
- A menu link scrolls to its part of the screen and takes `aria-current="page"`.
