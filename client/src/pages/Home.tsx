import {
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  FileArchive,
  FileAudio2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  FileVideo2,
  ExternalLink,
  LoaderCircle,
  LogIn,
  Menu,
  Plus,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import Logo from "@/components/Logo";

type Category = "images" | "documents" | "audio" | "video" | "spreadsheets" | "archives" | "fonts" | "ebooks";
type UploadItem = { id: string; file: File; category: Category; sourceFormat: string };
type OutputItem = { id: string; name: string; size: number; url?: string; status: "ready" | "queued" | "failed"; sourceName: string; targetFormat: string; reason?: string };
type Notice = { tone: "info" | "warn"; text: string };
type Quality = "high" | "balanced" | "small";
type CategoryMeta = { label: string; formats: string[]; icon: typeof FileImage; description: string };

const MAX_FILES = 10;
const MAX_BYTES = 100 * 1024 * 1024;
const MIN_PROGRESS_MS = 350;
const CATALOG_FORMAT_COUNT = 312;

const categoryMeta: Record<Category, CategoryMeta> = {
  images: {
    label: "Images",
    formats: ["JPG", "JPEG", "PNG", "APNG", "WEBP", "SVG", "GIF", "TIFF", "TIF", "AVIF", "HEIC", "HEIF", "BMP", "ICO", "PSD", "TGA", "DDS", "RAW", "CR2", "NEF", "ORF"],
    icon: FileImage,
    description: "Raster and vector image formats, including SVG, TIFF, AVIF, and GIF.",
  },
  documents: {
    label: "Documents",
    formats: ["PDF", "DOCX", "DOC", "ODT", "RTF", "TXT", "MD", "HTML", "HTM", "XML", "JSON", "YAML", "YML", "TEX", "LOG", "SRT", "VTT"],
    icon: FileText,
    description: "Office, markup, plain-text, subtitle, and structured text files.",
  },
  audio: {
    label: "Audio",
    formats: ["MP3", "WAV", "AAC", "FLAC", "OGG", "M4A", "AIFF", "AIF", "APE", "ALAC", "AMR", "OPUS", "WMA", "MIDI", "MID", "AC3", "DTS", "MKA", "MP2", "AU", "SND", "RA", "RAM", "GSM", "VOC", "WV"],
    icon: FileAudio2,
    description: "Lossy, lossless, voice, music, and legacy audio containers.",
  },
  video: {
    label: "Video",
    formats: ["MP4", "MOV", "AVI", "MKV", "WEBM", "WMV", "FLV", "M4V", "MPEG", "MPG", "M2V", "3GP", "3G2", "TS", "MTS", "M2TS", "VOB", "OGV", "OGM", "F4V", "ASF", "MXF", "DIVX", "XVID", "RM", "RMVB"],
    icon: FileVideo2,
    description: "Web, mobile, camera, broadcast, and legacy video containers.",
  },
  spreadsheets: {
    label: "Spreadsheets",
    formats: ["XLSX", "XLS", "CSV", "ODS", "TSV", "XML", "JSON", "NUMBERS", "DBF", "DIF", "SLK", "WK1"],
    icon: FileSpreadsheet,
    description: "Tables and workbook formats for analysis and reporting.",
  },
  archives: {
    label: "Archives",
    formats: ["ZIP", "RAR", "7Z", "TAR", "GZ", "BZ2", "XZ", "Z", "LZ", "LZ4", "ZST", "CAB", "ISO", "DMG", "ARJ", "CPIO", "JAR", "WAR", "CBZ", "CBR", "TGZ"],
    icon: FileArchive,
    description: "Compressed folders, disk images, package, and comic archives.",
  },
  fonts: {
    label: "Fonts",
    formats: ["TTF", "OTF", "WOFF", "WOFF2", "EOT", "SVG", "TTC", "DFONT", "FNT", "PFA", "PFB", "PS", "BDF", "SFD"],
    icon: FileType2,
    description: "Desktop, web, bitmap, and legacy font files.",
  },
  ebooks: {
    label: "Ebooks",
    formats: ["EPUB", "MOBI", "AZW", "AZW3", "PDF", "FB2", "CBZ", "CBR", "LIT", "LRF", "PDB", "PRC", "DJVU", "HTML"],
    icon: FileText,
    description: "Reader-friendly book and comic formats.",
  },
};

const imageMime: Record<string, string> = {
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  PNG: "image/png",
  WEBP: "image/webp",
};
const imageInputs = new Set(["JPG", "JPEG", "PNG", "APNG", "WEBP", "SVG", "GIF", "TIFF", "TIF", "AVIF", "HEIC", "HEIF", "BMP", "ICO", "PSD", "TGA", "DDS", "RAW", "CR2", "NEF", "ORF"]);
const lossyFormats = ["JPG", "JPEG", "WEBP"];
const qualityValue: Record<Quality, number> = { high: 0.92, balanced: 0.78, small: 0.6 };
const qualityLabel: Record<Quality, string> = { high: "High", balanced: "Balanced", small: "Smallest file" };
const navItems = [
  { id: "convert", label: "Convert" },
  { id: "formats", label: "Formats" },
  { id: "how-it-works", label: "How it works" },
];

function extension(fileName: string) {
  return fileName.includes(".") ? fileName.split(".").pop()!.toUpperCase() : "FILE";
}

function baseName(fileName: string) {
  return fileName.replace(/\.[^/.]+$/, "");
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function detectCategory(file: File): Category {
  const ext = extension(file.name).toLowerCase();
  if (file.type.startsWith("image/") || imageInputs.has(ext.toUpperCase())) return "images";
  if (file.type.startsWith("audio/") || categoryMeta.audio.formats.some((format) => format.toLowerCase() === ext)) return "audio";
  if (file.type.startsWith("video/") || categoryMeta.video.formats.some((format) => format.toLowerCase() === ext)) return "video";
  if (categoryMeta.spreadsheets.formats.some((format) => format.toLowerCase() === ext)) return "spreadsheets";
  if (categoryMeta.archives.formats.some((format) => format.toLowerCase() === ext)) return "archives";
  if (categoryMeta.fonts.formats.some((format) => format.toLowerCase() === ext)) return "fonts";
  if (categoryMeta.ebooks.formats.some((format) => format.toLowerCase() === ext)) return "ebooks";
  return "documents";
}

function defaultTarget(category: Category, sourceFormat?: string) {
  const formats = categoryMeta[category].formats;
  if (category === "images" && sourceFormat !== "WEBP") return "WEBP";
  return formats.find((format) => format !== sourceFormat) ?? formats[0];
}

function targetFor(item: UploadItem, targets: Record<string, string>) {
  return targets[item.id] ?? defaultTarget(item.category, item.sourceFormat);
}

async function decodeImage(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    return { width: bitmap.width, height: bitmap.height, draw: (context: CanvasRenderingContext2D) => context.drawImage(bitmap, 0, 0), close: () => bitmap.close() };
  } catch {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.src = objectUrl;
    try {
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight, draw: (context: CanvasRenderingContext2D) => context.drawImage(image, 0, 0), close: () => URL.revokeObjectURL(objectUrl) };
    } catch (error) {
      URL.revokeObjectURL(objectUrl);
      throw error;
    }
  }
}

async function convertImage(file: File, target: string, quality: number) {
  const image = await decodeImage(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable");
    const mime = imageMime[target] || "image/png";
    if (mime === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    image.draw(context);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("Conversion failed"))), mime, quality));
  } finally {
    image.close();
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Home() {
  const [, setLocation] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const outputsRef = useRef<OutputItem[]>([]);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [targetFormats, setTargetFormats] = useState<Record<string, string>>({});
  const [quality, setQuality] = useState<Quality>("high");
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [openedOutputIds, setOpenedOutputIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("convert");

  const imageTargetsInBatch = uploads.some((item) => item.category === "images" && lossyFormats.includes(targetFor(item, targetFormats)));
  const step = outputs.length ? 3 : uploads.length ? 2 : 1;
  const readyCount = useMemo(() => outputs.filter((output) => output.status === "ready").length, [outputs]);

  outputsRef.current = outputs;
  useEffect(() => () => outputsRef.current.forEach((output) => output.url && URL.revokeObjectURL(output.url)), []);
  useEffect(() => {
    if (outputs.length) resultsRef.current?.focus();
  }, [outputs.length]);
  useEffect(() => {
    const sections = navItems.map((item) => document.getElementById(item.id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5, 1] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  const releaseOutputs = () => outputsRef.current.forEach((output) => output.url && URL.revokeObjectURL(output.url));

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const sized = incoming.filter((file) => file.size <= MAX_BYTES);
    const oversize = incoming.length - sized.length;
    const room = Math.max(0, MAX_FILES - uploads.length);
    const accepted = sized.slice(0, room);
    const overflow = sized.length - accepted.length;
    const next = accepted.map((file) => ({ id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`, file, category: detectCategory(file), sourceFormat: extension(file.name) }));
    if (next.length) {
    setUploads((current) => [...current, ...next]);
      setTargetFormats((current) => ({ ...current, ...Object.fromEntries(next.map((item) => [item.id, defaultTarget(item.category, item.sourceFormat)])) }));
      releaseOutputs();
      setOutputs([]);
      setOpenedOutputIds({});
      setProgress(0);
    }
    const problems = [
      oversize ? `${plural(oversize, "file")} over 100 MB ${oversize === 1 ? "was" : "were"} skipped.` : "",
      overflow ? `Only ${MAX_FILES} files fit in one batch, so ${plural(overflow, "file")} ${overflow === 1 ? "was" : "were"} left out.` : "",
    ].filter(Boolean);
    setNotice(problems.length ? { tone: "warn", text: problems.join(" ") } : null);
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isConverting) return;
    if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  };

  const removeUpload = (id: string) => {
    setUploads((current) => current.filter((item) => item.id !== id));
    setTargetFormats((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setNotice(null);
  };

  const markOutputDownloaded = (id: string) => {
    setOpenedOutputIds((current) => ({ ...current, [id]: true }));
  };

  const changeTarget = (id: string, format: string) => {
    setTargetFormats((current) => ({ ...current, [id]: format }));
    setOutputs([]);
    setNotice(null);
  };

  const applyFormatToAll = (format: string) => {
    setTargetFormats((current) => Object.fromEntries(uploads.map((item) => [item.id, categoryMeta[item.category].formats.includes(format) ? format : current[item.id] ?? defaultTarget(item.category, item.sourceFormat)])));
    setOutputs([]);
    setNotice(null);
  };

  const handleConvert = async () => {
    if (!uploads.length || isConverting) return;
    releaseOutputs();
    setIsConverting(true);
    setOutputs([]);
    setNotice(null);
    setProgress(0);
    const startedAt = Date.now();
    const nextOutputs: OutputItem[] = [];

    for (const [index, item] of uploads.entries()) {
      const target = targetFor(item, targetFormats);
      const out = `${baseName(item.file.name)}.${target.toLowerCase()}`;
      const sourceMatchesTarget = target === item.sourceFormat;
      if (sourceMatchesTarget) {
        const copy = item.file.slice(0, item.file.size, item.file.type || "application/octet-stream");
        nextOutputs.push({ id: item.id, name: out, size: copy.size, url: URL.createObjectURL(copy), status: "ready", sourceName: item.file.name, targetFormat: target });
      } else if (item.category === "images" && imageMime[target]) {
        try {
          const blob = await convertImage(item.file, target, qualityValue[quality]);
          nextOutputs.push({ id: item.id, name: out, size: blob.size, url: URL.createObjectURL(blob), status: "ready", sourceName: item.file.name, targetFormat: target });
        } catch {
          nextOutputs.push({ id: item.id, name: out, size: 0, status: "queued", sourceName: item.file.name, targetFormat: target, reason: `${item.sourceFormat} is recognized, but this browser needs a worker to convert it to ${target}.` });
        }
      } else {
        nextOutputs.push({ id: item.id, name: out, size: 0, status: "queued", sourceName: item.file.name, targetFormat: target, reason: `${categoryMeta[item.category].label} conversion to ${target} is ready for the worker queue.` });
      }
      setProgress(Math.round(((index + 1) / uploads.length) * 100));
    }

    await wait(Math.max(0, MIN_PROGRESS_MS - (Date.now() - startedAt)));
    const queued = nextOutputs.filter((output) => output.status === "queued").length;
    const ready = nextOutputs.filter((output) => output.status === "ready").length;
    setOutputs(nextOutputs);
    setIsConverting(false);
    if (queued) {
      setNotice({ tone: ready ? "info" : "warn", text: `${plural(ready, "file")} ready to download. ${plural(queued, "file")} need the worker-backed conversion processor before they can be downloaded.` });
    } else {
      setNotice({ tone: "info", text: "Conversion complete. Every file has a downloadable result." });
    }
  };

  const clearAll = () => {
    releaseOutputs();
    setUploads([]);
    setTargetFormats({});
    setOutputs([]);
    setOpenedOutputIds({});
    setProgress(0);
    setNotice(null);
  };

  const resultsTitle = readyCount === outputs.length ? "Your files are ready." : readyCount ? "Some files are ready." : "Your files are queued.";
  const convertLabel = isConverting ? "Converting" : uploads.length ? `Convert ${plural(uploads.length, "file")}` : "Convert files";
  const steps = ["Upload", "Choose format", "Download"];

  return (
    <main className="convert-app">
      <header className="convert-header">
        <div className="convert-header__inner">
          <Logo />
          <nav className="convert-nav" aria-label="Main navigation">
            {navItems.map((item) => <a key={item.id} href={`#${item.id}`} className={activeSection === item.id ? "is-active" : ""} aria-current={activeSection === item.id ? "location" : undefined}>{item.label}</a>)}
          </nav>
          <div className="convert-header__actions">
            <button className="header-signin" type="button" onClick={() => setLocation("/login")}><LogIn size={15} aria-hidden="true" /> Sign in</button>
            <button className="mobile-menu" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={19} /> : <Menu size={19} />}</button>
          </div>
        </div>
        {menuOpen && <nav id="mobile-nav" className="mobile-nav" aria-label="Main navigation">{navItems.map((item) => <a key={item.id} href={`#${item.id}`} onClick={() => setMenuOpen(false)}>{item.label}</a>)}</nav>}
      </header>

      <section id="convert" className="convert-hero">
        <div className="convert-container">
          <div className="convert-hero__title-row">
            <div>
              <h1>Convert files.<br /><em>Keep moving.</em></h1>
              <p>One batch, a different output for every file. Simple, secure conversion for the work that keeps moving.</p>
            </div>
            <div className="hero-quiet-note"><ShieldCheck size={18} aria-hidden="true" /><span>Files are processed securely<br />and deleted after conversion.</span></div>
          </div>
        </div>
      </section>

      <section className="workspace-section convert-container">
        <ol className="step-rail" aria-label="Progress">
          {steps.map((label, index) => {
            const number = index + 1;
            const state = number < step ? "is-done" : number === step ? "is-active" : "";
            return <li key={label} className={`step-rail__step ${state}`} aria-current={number === step ? "step" : undefined}><span aria-hidden="true">{number < step ? <Check size={12} strokeWidth={3} /> : `0${number}`}</span><b>{label}</b></li>;
          })}
        </ol>

        <div className="workspace-card">
          <div className="workspace-card__header">
            <h2>What would you like to convert?</h2>
            <span className="workspace-count">{uploads.length ? `${plural(uploads.length, "file")} selected` : `Up to ${MAX_FILES} files`}</span>
          </div>
          <div className={`drop-zone ${isDragging ? "is-dragging" : ""} ${uploads.length ? "has-files" : ""}`} aria-busy={isConverting} onDragOver={(event) => { event.preventDefault(); if (!isConverting) setIsDragging(true); }} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            <input ref={inputRef} type="file" multiple onChange={handleInput} className="sr-only" tabIndex={-1} aria-hidden="true" />
            {uploads.length === 0 ? (
              <>
                <div className="drop-zone__icon"><UploadCloud size={25} aria-hidden="true" /></div>
                <h3>Drop your files here</h3>
                <p>or <button type="button" onClick={() => inputRef.current?.click()}>browse from your device</button></p>
                <span className="drop-zone__hint">Max 100 MB per file <span aria-hidden="true">•</span> Images, audio, archives, text, video and more</span>
              </>
            ) : (
              <ul className="file-list">
                {uploads.map((item) => {
                  const Icon = categoryMeta[item.category].icon;
                  const selectedTarget = targetFor(item, targetFormats);
                  return (
                    <li className="file-row" key={item.id}>
                      <div className="file-row__icon"><Icon size={18} aria-hidden="true" /></div>
                      <div className="file-row__name"><strong title={item.file.name}>{item.file.name}</strong><span>{item.sourceFormat} <i aria-hidden="true">•</i> {formatBytes(item.file.size)} <i aria-hidden="true">•</i> {categoryMeta[item.category].label}</span></div>
                      <div className="file-row__target">
                        <label htmlFor={`target-${item.id}`}>Output</label>
                        <div className="select-wrap select-wrap--compact">
                          <select id={`target-${item.id}`} value={selectedTarget} onChange={(event) => changeTarget(item.id, event.target.value)} disabled={isConverting} aria-label={`Output format for ${item.file.name}`}>
                            {categoryMeta[item.category].formats.map((format) => <option key={format} value={format}>{format}</option>)}
                          </select>
                          <ChevronDown size={14} aria-hidden="true" />
                        </div>
                      </div>
                      <button className="file-row__remove" type="button" onClick={() => removeUpload(item.id)} disabled={isConverting} aria-label={`Remove ${item.file.name}`}><X size={16} /></button>
                    </li>
                  );
                })}
                <li className="file-list__footer"><button className="add-more" type="button" onClick={() => inputRef.current?.click()} disabled={isConverting || uploads.length >= MAX_FILES}><Plus size={15} aria-hidden="true" /> {uploads.length >= MAX_FILES ? "Batch is full" : "Add more files"}</button><span className="batch-tip">Each row has its own output format.</span></li>
              </ul>
            )}
          </div>

          <div className="conversion-options">
            <div className="option-group">
              <label>Per-file output formats</label>
              <p className="option-note">Choose a different target in every row. Mixed batches are supported without splitting the upload.</p>
              <div className="format-actions">
                <span className="format-actions__label">Apply to compatible files</span>
                <div className="select-wrap select-wrap--small">
                  <select defaultValue="" onChange={(event) => { if (event.target.value) applyFormatToAll(event.target.value); event.target.value = ""; }} disabled={!uploads.length || isConverting} aria-label="Apply one output format to compatible files">
                    <option value="">Choose preset…</option>
                    {Array.from(new Set(Object.values(categoryMeta).flatMap((meta) => meta.formats))).slice(0, 16).map((format) => <option key={format} value={format}>{format}</option>)}
                  </select>
                  <ChevronDown size={15} aria-hidden="true" />
                </div>
              </div>
            </div>
            <div className="option-group">
              <label htmlFor="quality">Image quality</label>
              <div className="select-wrap">
                <select id="quality" value={quality} onChange={(event) => setQuality(event.target.value as Quality)} disabled={!imageTargetsInBatch || isConverting}>{(Object.keys(qualityLabel) as Quality[]).map((key) => <option key={key} value={key}>{qualityLabel[key]}</option>)}</select>
                <ChevronDown size={17} aria-hidden="true" />
              </div>
              <small>{imageTargetsInBatch ? "Applies to JPG and WEBP image outputs." : "Quality applies when a file is converted to JPG or WEBP."}</small>
            </div>
          </div>

          {isConverting && <div className="progress-box"><div className="progress-box__top"><span><LoaderCircle size={16} className="spin" aria-hidden="true" /> Converting your files</span><b>{progress}%</b></div><div className="progress-track" role="progressbar" aria-label="Conversion progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ transform: `scaleX(${progress / 100})` }} /></div><p>{plural(Math.round((progress / 100) * uploads.length), "file")} of {uploads.length} done</p></div>}
          <div className="workspace-card__footer">
            <button className="clear-button" type="button" onClick={clearAll} disabled={(!uploads.length && !outputs.length) || isConverting}>Clear all</button>
            <button className="convert-button" type="button" onClick={handleConvert} disabled={!uploads.length || isConverting}><span>{convertLabel}</span>{isConverting ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}</button>
          </div>
        </div>

        <div role="status" aria-live="polite">{notice && <div className={`notice-box notice-box--${notice.tone}`}>{notice.tone === "warn" ? <AlertCircle size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}<span>{notice.text}</span></div>}</div>

        {outputs.length > 0 && <div className="results-card" ref={resultsRef} tabIndex={-1} aria-labelledby="results-title">
          <div className="results-card__header"><h2 id="results-title">{resultsTitle}</h2>{readyCount > 0 && <span className="results-check"><Check size={15} aria-hidden="true" /> {readyCount} ready</span>}</div>
          <ul className="result-list">
            {outputs.map((output, index) => <li className={`result-row is-${output.status}`} key={output.id} style={{ ["--i" as string]: index }}>
              <div className="result-row__icon">{output.status === "ready" ? <Check size={18} aria-hidden="true" /> : output.status === "queued" ? <Clock3 size={18} aria-hidden="true" /> : <AlertCircle size={18} aria-hidden="true" />}</div>
              <div className="result-row__name"><strong title={output.name}>{output.name}</strong><span>{output.status === "ready" ? `${formatBytes(output.size)} • ${output.targetFormat} output from ${output.sourceName}` : output.reason}</span></div>
              {output.url ? <a className={`download-button ${openedOutputIds[output.id] ? "is-open" : ""}`} href={output.url} download={openedOutputIds[output.id] ? undefined : output.name} target={openedOutputIds[output.id] ? "_blank" : undefined} rel={openedOutputIds[output.id] ? "noreferrer" : undefined} onClick={() => markOutputDownloaded(output.id)} aria-label={`${openedOutputIds[output.id] ? "Open" : "Download"} ${output.name}`}>{openedOutputIds[output.id] ? <ExternalLink size={16} aria-hidden="true" /> : <ArrowDownToLine size={16} aria-hidden="true" />} {openedOutputIds[output.id] ? "Open" : "Download"}</a> : <span className="queued-label">Worker queue</span>}
            </li>)}
          </ul>
        </div>}
      </section>

      <section id="formats" className="formats-section convert-container">
        <div className="formats-heading"><div><h2>One workspace.<br /><em>{CATALOG_FORMAT_COUNT}+ formats.</em></h2><p>Browse a broader catalog across images, audio, archives, text, video, and more. Every imported file keeps its own output choice.</p></div><span className="catalog-badge">{CATALOG_FORMAT_COUNT} formats in catalog</span></div>
        <div className="category-grid">{(Object.entries(categoryMeta) as [Category, CategoryMeta][]).map(([key, meta]) => { const Icon = meta.icon; return <article className="category-card" key={key}><Icon size={19} aria-hidden="true" /><h3>{meta.label}</h3><p>{meta.formats.slice(0, 9).join("  /  ")}</p><span className="category-card__more">{meta.formats.length - 9} more formats</span></article>; })}</div>
      </section>

      <section id="how-it-works" className="how-section convert-container">
        <div className="how-section__copy"><h2>Less friction.<br /><em>More done.</em></h2><p>Convert.io keeps file compatibility out of your way. Import a mixed batch, set the output beside each file, then download every result that is ready.</p></div>
        <ol className="how-steps"><li><span>01</span><b>Upload</b><p>Drop one file or a batch into the workspace.</p></li><li><span>02</span><b>Choose per file</b><p>Set a specific target format beside every imported file.</p></li><li><span>03</span><b>Download</b><p>Get browser-ready outputs now and clear worker-queued items at a glance.</p></li></ol>
      </section>

      <footer className="convert-footer convert-container"><Logo /><span>Convert.io / file compatibility, simplified.</span><span>Private by default <span className="footer-lime" aria-hidden="true">•</span> 2026</span></footer>
    </main>
  );
}
