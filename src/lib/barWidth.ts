/** Reference zoom from tokens.css. Used only when the lane canvas has not been measured. */
export const REFERENCE_BAR_WIDTH = 54;

/**
 * Fit `barsInView` across the measured lane canvas.
 * Never lock the grid to 54px — that width is the 100% zoom reference only.
 */
export function computeBarWidth(laneCanvasWidth: number, barsInView: number): number {
  if (!(laneCanvasWidth > 0) || !(barsInView > 0)) return REFERENCE_BAR_WIDTH;
  return laneCanvasWidth / barsInView;
}
