// The preview of each view: the size and rate it is recorded at, and the most its video may
// weigh (docs/ARCHITECTURE.md, Previews; PRD, NFR-08). Read by the recorder, the gallery,
// the canvas, and the tests, so that a change is made here alone.
export const PREVIEWS = {
  // The page is laid out at 1280 by 800 and pictured at a scale of 1.125: twice the panel
  // that rests in front, which is what a screen of two pixels to a point shows of it.
  desktop: { width: 1440, height: 900, fps: 60, most: 3.5 * 1024 ** 2 },
  // Twice the phone's own width: the panel becomes the whole screen in the flight.
  mobile: { width: 780, height: 1388, fps: 30, most: 2.5 * 1024 ** 2 },
} as const;
