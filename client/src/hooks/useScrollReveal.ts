import { useEffect } from "react";

/**
 * Eases in every `[data-reveal]` element as it is scrolled to. Content is
 * visible by default: only elements still below the fold are hidden, and
 * nothing is hidden when the user prefers reduced motion.
 */
export function useScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter(
      (node) => node.getBoundingClientRect().top > window.innerHeight,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = "in";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const node of nodes) {
      node.dataset.reveal = "pending";
      observer.observe(node);
    }
    return () => {
      observer.disconnect();
      for (const node of nodes) node.dataset.reveal = "";
    };
  }, []);
}
