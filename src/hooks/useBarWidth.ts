import { useLayoutEffect, useState, type RefObject } from "react";
import { computeBarWidth } from "../lib/barWidth";

export function useBarWidth(ref: RefObject<HTMLElement | null>, barsInView: number): number {
  const [width, setWidth] = useState(() => computeBarWidth(0, barsInView));

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setWidth(computeBarWidth(element.clientWidth, barsInView));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, barsInView]);

  return width;
}
