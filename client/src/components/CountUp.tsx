import { useEffect, useRef, useState } from "react";

/** Counts from 0 to `value` once, the first time it is scrolled into view. */
export default function CountUp({ value, duration = 1800 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    setShown(0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / duration));
          setShown(Math.round(value * t ** 3)); // ease-in: slow build, fast finish
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="count-up">
      {/* Invisible final value reserves the exact width, so nothing shifts while counting. */}
      <span aria-hidden="true" className="invisible">{value}</span>
      <span aria-hidden="true" className="count-up__value">{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
