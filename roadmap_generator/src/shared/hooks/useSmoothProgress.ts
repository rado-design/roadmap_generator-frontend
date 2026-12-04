import { useEffect, useState } from "react";

/**
 * Smoothly advances progress toward `ceiling` while `active` is true, without jumping ahead of `minimum`.
 */
export function useSmoothProgress(active: boolean, minimum: number, ceiling: number) {
  const [crept, setCrept] = useState(minimum);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setCrept((current) => {
        const baseline = Math.max(current, minimum);
        if (baseline >= ceiling) return baseline;
        const step = Math.max(0.4, (ceiling - baseline) * 0.14);
        return Math.min(ceiling, baseline + step);
      });
    }, 450);
    return () => window.clearInterval(timer);
  }, [active, ceiling, minimum]);

  if (!active) return minimum;
  return Math.max(minimum, Math.min(ceiling, crept));
}
