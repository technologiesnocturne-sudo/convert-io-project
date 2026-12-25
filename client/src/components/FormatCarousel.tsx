import { Pause, Play, type LucideIcon } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { BROWSER_IMAGE_OUTPUTS, CATEGORIES, categoryMeta, type Category } from "@/lib/formats";

/**
 * File types on a half wheel whose hub sits at the right edge. It turns
 * counterclockwise: cards come in from the upper right, sweep past the front,
 * leave at the lower right and come round again. Motion is pure CSS; under
 * reduced motion the same cards lay out as a still grid.
 */
export default function FormatCarousel({ icons }: { icons: Record<Category, LucideIcon> }) {
  const [paused, setPaused] = useState(false);

  return (
    <div className={`format-wheel ${paused ? "is-paused" : ""}`} role="region" aria-label="Supported file types by category">
      <div className="format-wheel__stage">
        <ul className="format-wheel__ring">
          {CATEGORIES.map((key, index) => {
            const meta = categoryMeta[key];
            const Icon = icons[key];
            return (
              <li key={key} className="format-slide" style={{ "--i": index, "--count": CATEGORIES.length } as CSSProperties}>
                <header>
                  <Icon size={17} aria-hidden="true" />
                  <h3>{meta.label}</h3>
                  <span>{meta.formats.length}</span>
                </header>
                <ul>
                  {meta.formats.map((format) => {
                    const inBrowser = key === "images" && BROWSER_IMAGE_OUTPUTS.has(format);
                    return (
                      <li key={format} className={inBrowser ? "is-browser" : undefined}>
                        {format}
                        {inBrowser ? <span className="sr-only"> (converts in browser)</span> : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="format-wheel__footer">
        <p>Highlighted formats convert in your browser. The rest queue for a worker.</p>
        <Button type="button" variant="ghost" size="icon" className="format-wheel__toggle size-11 rounded-full" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Play wheel" : "Pause wheel"}>
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}
