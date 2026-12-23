/**
 * Centralized format registry for Convert.io.
 *
 * Every entry states the engine that would perform the conversion and
 * whether that path is actually available today. The UI must never
 * advertise a format as converted unless its status here is "available"
 * (browser image conversion) or the user picked the source format itself
 * (same-format copy). Everything else is honestly queued for the
 * worker-backed processor described in architecture.md.
 */

export type Category =
  | "images"
  | "documents"
  | "audio"
  | "video"
  | "spreadsheets"
  | "archives"
  | "fonts"
  | "ebooks";

export type EngineId =
  | "browser-image"
  | "same-format-copy"
  | "worker:ffmpeg"
  | "worker:fonttools"
  | "worker:libreoffice"
  | "worker:imagemagick"
  | "worker:archive"
  | "worker:calibre"
  | "worker:generic";

export type Availability = "available" | "queued";

export interface FormatEntry {
  ext: string;
  mime: string;
  engine: EngineId;
  availability: Availability;
}

export interface CategoryMeta {
  label: string;
  description: string;
  /** Canonical output formats offered for files in this category. */
  formats: string[];
  /** MIME type used for same-format copies and queued placeholders. */
  mime: string;
}

const entry = (
  ext: string,
  mime: string,
  engine: EngineId,
  availability: Availability = "queued",
): FormatEntry => ({ ext, mime, engine, availability });

/** Formats the browser canvas can actually encode today. */
export const BROWSER_IMAGE_OUTPUTS = new Set(["JPG", "JPEG", "PNG", "WEBP"]);

export const IMAGE_MIME: Record<string, string> = {
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  PNG: "image/png",
  WEBP: "image/webp",
};

const OCTET = "application/octet-stream";

export const categoryMeta: Record<Category, CategoryMeta> = {
  images: {
    label: "Images",
    description: "Raster and vector image formats, including SVG, TIFF, AVIF, and GIF.",
    mime: "image/*",
    formats: ["JPG", "JPEG", "PNG", "APNG", "WEBP", "SVG", "GIF", "TIFF", "TIF", "AVIF", "HEIC", "HEIF", "BMP", "ICO", "PSD", "TGA", "DDS", "RAW", "CR2", "NEF", "ORF"],
  },
  documents: {
    label: "Documents",
    description: "Office, markup, plain-text, subtitle, and structured text files.",
    mime: "application/octet-stream",
    formats: ["PDF", "DOCX", "DOC", "ODT", "RTF", "TXT", "MD", "HTML", "HTM", "XML", "JSON", "YAML", "YML", "TEX", "LOG", "SRT", "VTT"],
  },
  audio: {
    label: "Audio",
    description: "Lossy, lossless, voice, music, and legacy audio containers.",
    mime: "audio/*",
    formats: ["MP3", "WAV", "AAC", "FLAC", "OGG", "M4A", "AIFF", "AIF", "APE", "ALAC", "AMR", "OPUS", "WMA", "MIDI", "MID", "AC3", "DTS", "MKA", "MP2", "AU", "SND", "RA", "RAM", "GSM", "VOC", "WV"],
  },
  video: {
    label: "Video",
    description: "Web, mobile, camera, broadcast, and legacy video containers.",
    mime: "video/*",
    formats: ["MP4", "MOV", "AVI", "MKV", "WEBM", "WMV", "FLV", "M4V", "MPEG", "MPG", "M2V", "3GP", "3G2", "TS", "MTS", "M2TS", "VOB", "OGV", "OGM", "F4V", "ASF", "MXF", "DIVX", "XVID", "RM", "RMVB"],
  },
  spreadsheets: {
    label: "Spreadsheets",
    description: "Tables and workbook formats for analysis and reporting.",
    mime: "application/octet-stream",
    formats: ["XLSX", "XLS", "CSV", "ODS", "TSV", "XML", "JSON", "NUMBERS", "DBF", "DIF", "SLK", "WK1"],
  },
  archives: {
    label: "Archives",
    description: "Compressed folders, disk images, package, and comic archives.",
    mime: "application/octet-stream",
    formats: ["ZIP", "RAR", "7Z", "TAR", "GZ", "BZ2", "XZ", "Z", "LZ", "LZ4", "ZST", "CAB", "ISO", "DMG", "ARJ", "CPIO", "JAR", "WAR", "CBZ", "CBR", "TGZ"],
  },
  fonts: {
    label: "Fonts",
    description: "Desktop, web, bitmap, and legacy font files.",
    mime: "font/*",
    formats: ["TTF", "OTF", "WOFF", "WOFF2", "EOT", "SVG", "TTC", "DFONT", "FNT", "PFA", "PFB", "PS", "BDF", "SFD"],
  },
  ebooks: {
    label: "Ebooks",
    description: "Reader-friendly book and comic formats.",
    mime: "application/octet-stream",
    formats: ["EPUB", "MOBI", "AZW", "AZW3", "PDF", "FB2", "CBZ", "CBR", "LIT", "LRF", "PDB", "PRC", "DJVU", "HTML"],
  },
};

export const CATEGORIES = Object.keys(categoryMeta) as Category[];

/** Unique format extensions across the whole catalog (for honest counts). */
export const CATALOG_FORMATS: string[] = Array.from(
  new Set(CATEGORIES.flatMap((category) => categoryMeta[category].formats)),
);

/** Formats this browser build can encode right now. */
export const BROWSER_SUPPORTED_FORMATS: string[] = Array.from(BROWSER_IMAGE_OUTPUTS);

/**
 * Registry lookup. Same-format copies are always available; browser
 * image outputs are available; everything else is queued for a worker.
 */
export function formatEntry(category: Category, ext: string, sourceExt?: string): FormatEntry {
  const normalized = ext.toUpperCase();
  if (sourceExt && normalized === sourceExt.toUpperCase()) {
    return entry(normalized, categoryMeta[category].mime, "same-format-copy", "available");
  }
  if (category === "images" && BROWSER_IMAGE_OUTPUTS.has(normalized)) {
    return entry(normalized, IMAGE_MIME[normalized], "browser-image", "available");
  }
  const engine: EngineId =
    category === "audio" || category === "video"
      ? "worker:ffmpeg"
      : category === "fonts"
        ? "worker:fonttools"
        : category === "archives"
          ? "worker:archive"
          : category === "ebooks"
            ? "worker:calibre"
            : category === "documents" || category === "spreadsheets"
              ? "worker:libreoffice"
              : category === "images"
                ? "worker:imagemagick"
                : "worker:generic";
  return entry(normalized, OCTET, engine);
}

export function engineLabel(engine: EngineId): string {
  switch (engine) {
    case "browser-image":
      return "Browser image engine";
    case "same-format-copy":
      return "Same-format copy";
    case "worker:ffmpeg":
      return "ffmpeg worker";
    case "worker:fonttools":
      return "fontTools worker";
    case "worker:libreoffice":
      return "LibreOffice worker";
    case "worker:imagemagick":
      return "ImageMagick worker";
    case "worker:archive":
      return "Archive worker";
    case "worker:calibre":
      return "Calibre worker";
    default:
      return "Conversion worker";
  }
}

/** Image inputs the browser may decode (createImageBitmap / <img> fallback). */
export const IMAGE_INPUT_FORMATS = new Set(categoryMeta.images.formats);

export function extensionOf(fileName: string): string {
  return fileName.includes(".") ? fileName.split(".").pop()!.toUpperCase() : "FILE";
}

export function baseNameOf(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, "");
}

export function detectCategory(file: File): Category {
  const ext = extensionOf(file.name);
  if (file.type.startsWith("image/") || IMAGE_INPUT_FORMATS.has(ext)) return "images";
  if (file.type.startsWith("audio/") || categoryMeta.audio.formats.includes(ext)) return "audio";
  if (file.type.startsWith("video/") || categoryMeta.video.formats.includes(ext)) return "video";
  if (categoryMeta.spreadsheets.formats.includes(ext)) return "spreadsheets";
  if (categoryMeta.archives.formats.includes(ext)) return "archives";
  if (categoryMeta.fonts.formats.includes(ext)) return "fonts";
  if (categoryMeta.ebooks.formats.includes(ext)) return "ebooks";
  return "documents";
}

export function defaultTarget(category: Category, sourceFormat?: string): string {
  const formats = categoryMeta[category].formats;
  if (category === "images" && sourceFormat !== "WEBP") return "WEBP";
  return formats.find((format) => format !== sourceFormat) ?? formats[0];
}
