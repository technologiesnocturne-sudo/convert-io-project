import { describe, expect, it } from "vitest";
import {
  baseNameOf,
  BROWSER_IMAGE_OUTPUTS,
  CATALOG_FORMATS,
  CATEGORIES,
  categoryMeta,
  defaultTarget,
  detectCategory,
  extensionOf,
  formatEntry,
} from "./formats";

describe("format registry", () => {
  it("reports the honest unique catalog count", () => {
    // 151 listed entries, 144 unique extensions (SVG/PDF/HTML/XML/JSON/CBZ/CBR repeat).
    expect(CATALOG_FORMATS.length).toBe(144);
    expect(new Set(CATALOG_FORMATS).size).toBe(CATALOG_FORMATS.length);
  });

  it("only browser image outputs are available besides same-format copies", () => {
    for (const category of CATEGORIES) {
      for (const format of categoryMeta[category].formats) {
        const info = formatEntry(category, format, "ZZZ");
        if (category === "images" && BROWSER_IMAGE_OUTPUTS.has(format)) {
          expect(info.availability).toBe("available");
          expect(info.engine).toBe("browser-image");
        } else {
          expect(info.availability).toBe("queued");
        }
      }
    }
  });

  it("marks same-format selections available as copies", () => {
    expect(formatEntry("audio", "MP3", "mp3").engine).toBe("same-format-copy");
    expect(formatEntry("audio", "MP3", "mp3").availability).toBe("available");
    expect(formatEntry("images", "SVG", "svg").availability).toBe("available");
  });

  it("detects categories from extension and MIME", () => {
    expect(detectCategory(new File(["x"], "photo.png", { type: "image/png" }))).toBe("images");
    expect(detectCategory(new File(["x"], "song.flac", { type: "audio/flac" }))).toBe("audio");
    expect(detectCategory(new File(["x"], "clip.mkv", { type: "video/x-matroska" }))).toBe("video");
    expect(detectCategory(new File(["x"], "archive.7z"))).toBe("archives");
    expect(detectCategory(new File(["x"], "font.woff2"))).toBe("fonts");
    expect(detectCategory(new File(["x"], "book.epub"))).toBe("ebooks");
    expect(detectCategory(new File(["x"], "notes.txt"))).toBe("documents");
  });

  it("defaults image targets to WEBP and avoids the source format", () => {
    expect(defaultTarget("images", "PNG")).toBe("WEBP");
    expect(defaultTarget("images", "WEBP")).not.toBe("WEBP");
    expect(defaultTarget("audio", "MP3")).not.toBe("MP3");
  });

  it("parses extensions and base names", () => {
    expect(extensionOf("archive.tar.gz")).toBe("GZ");
    expect(extensionOf("no-extension")).toBe("FILE");
    expect(baseNameOf("photo.PNG")).toBe("photo");
  });
});
