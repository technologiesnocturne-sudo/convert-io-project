import {
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  Check,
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
  RotateCcw,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import JSZip from "jszip";
import Logo from "@/components/Logo";
import SpotlightCard from "@/components/SpotlightCard";
import StatusMark from "@/components/StatusMark";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIsMobile } from "@/hooks/useMobile";
import {
  baseNameOf,
  BROWSER_IMAGE_OUTPUTS,
  BROWSER_SUPPORTED_FORMATS,
  CATALOG_FORMATS,
  CATEGORIES,
  categoryMeta,
  detectCategory,
  defaultTarget,
  engineLabel,
  extensionOf,
  formatEntry,
  IMAGE_MIME,
  type Category,
  type CategoryMeta,
} from "@/lib/formats";

type UploadItem = { id: string; file: File; category: Category; sourceFormat: string };
type OutputStatus = "ready" | "queued" | "failed";
type OutputItem = {
  id: string;
  name: string;
  size: number;
  url?: string;
  blob?: Blob;
  status: OutputStatus;
  sourceName: string;
  targetFormat: string;
  reason?: string;
};
type Notice = { tone: "info" | "warn"; text: string };
type Quality = "high" | "balanced" | "small";

const MAX_FILES = 10;
const MAX_BYTES = 100 * 1024 * 1024;
const MIN_PROGRESS_MS = 350;

const categoryIcon: Record<Category, typeof FileImage> = {
  images: FileImage,
  documents: FileText,
  audio: FileAudio2,
  video: FileVideo2,
  spreadsheets: FileSpreadsheet,
  archives: FileArchive,
  fonts: FileType2,
  ebooks: FileText,
};

const lossyFormats = ["JPG", "JPEG", "WEBP"];
const qualityValue: Record<Quality, number> = { high: 0.92, balanced: 0.78, small: 0.6 };
const qualityLabel: Record<Quality, string> = { high: "High", balanced: "Balanced", small: "Smallest file" };
const navItems = [
  { id: "convert", label: "Convert" },
  { id: "formats", label: "Formats" },
  { id: "how-it-works", label: "How it works" },
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Middle-truncate long names so the extension stays visible (design.md §8). */
function truncateMiddle(name: string, max = 34): string {
  if (name.length <= max) return name;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot) : "";
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const keep = Math.max(8, max - ext.length - 1);
  const head = Math.min(stem.length, Math.ceil(keep * 0.62));
  const tail = Math.min(stem.length - head, keep - head);
  return `${stem.slice(0, head)}…${tail > 0 ? stem.slice(-tail) : ""}${ext}`;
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
    const mime = IMAGE_MIME[target] || "image/png";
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

function targetFor(item: UploadItem, targets: Record<string, string>) {
  return targets[item.id] ?? defaultTarget(item.category, item.sourceFormat);
}

/** Searchable, grouped format picker — Popover + Command on desktop. */
function FormatPicker({
  item,
  value,
  disabled,
  onChange,
}: {
  item: UploadItem;
  value: string;
  disabled?: boolean;
  onChange: (format: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const formats = categoryMeta[item.category].formats;
  const current = formatEntry(item.category, value, item.sourceFormat);

  const pickerBody = (
    <Command>
      <CommandInput placeholder={`Search ${categoryMeta[item.category].label.toLowerCase()} formats…`} aria-label={`Search output formats for ${item.file.name}`} />
      <CommandList>
        <CommandEmpty>No format matches your search.</CommandEmpty>
        <CommandGroup heading={categoryMeta[item.category].label}>
          {formats.map((format) => {
            const info = formatEntry(item.category, format, item.sourceFormat);
            return (
              <CommandItem
                key={format}
                value={`${format} ${engineLabel(info.engine)}`}
                onSelect={() => {
                  onChange(format);
                  setOpen(false);
                }}
              >
                <span className="flex-1">{format}</span>
                {format === item.sourceFormat ? (
                  <Badge variant="secondary">Copy</Badge>
                ) : info.availability === "available" ? (
                  <Badge>Browser</Badge>
                ) : (
                  <Badge variant="outline">Worker queue</Badge>
                )}
                {format === value ? <Check aria-hidden="true" /> : null}
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );

  const trigger = (
    <Button
      type="button"
      variant="outline"
      role="combobox"
      onClick={() => !disabled && setOpen((value) => !value)}
      aria-expanded={open}
      aria-label={`Output format for ${item.file.name}: ${value}. ${current.availability === "available" ? engineLabel(current.engine) : `${engineLabel(current.engine)} — queued`}`}
      disabled={disabled}
      className="w-full justify-between font-medium"
    >
      <span className="truncate">{value}</span>
      {current.availability === "available" ? (
        <Badge>{current.engine === "same-format-copy" ? "Copy" : "Browser"}</Badge>
      ) : (
        <Badge variant="outline">Queue</Badge>
      )}
    </Button>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Output format for {truncateMiddle(item.file.name, 28)}</DrawerTitle>
              <DrawerDescription>{categoryMeta[item.category].label} formats. Worker formats are queued, not converted in the browser.</DrawerDescription>
            </DrawerHeader>
            <div className="px-4 pb-6">{pickerBody}</div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        {pickerBody}
      </PopoverContent>
    </Popover>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const outputsRef = useRef<OutputItem[]>([]);
  const rowRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [targetFormats, setTargetFormats] = useState<Record<string, string>>({});
  const [quality, setQuality] = useState<Quality>("high");
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [openedOutputIds, setOpenedOutputIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("convert");
  const [zipping, setZipping] = useState(false);
  const [zipNotice, setZipNotice] = useState<string | null>(null);
  const [batchSize, setBatchSize] = useState(0);
  const [presetValue, setPresetValue] = useState<string>("");

  const imageTargetsInBatch = uploads.some((item) => item.category === "images" && lossyFormats.includes(targetFor(item, targetFormats)));
  const step = outputs.length ? 3 : uploads.length ? 2 : 1;
  const readyCount = useMemo(() => outputs.filter((output) => output.status === "ready").length, [outputs]);
  const readyOutputs = useMemo(() => outputs.filter((output) => output.status === "ready" && output.blob), [outputs]);

  outputsRef.current = outputs;
  useEffect(() => () => outputsRef.current.forEach((output) => output.url && URL.revokeObjectURL(output.url)), []);
  const prevOutputsLength = useRef(0);
  useEffect(() => {
    if (prevOutputsLength.current === 0 && outputs.length > 0) resultsRef.current?.focus();
    prevOutputsLength.current = outputs.length;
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
    // Room is derived from the latest uploads via a functional update so
    // rapid successive adds cannot exceed MAX_FILES (no stale closure).
    // IDs/targets are computed up front; the updater only slices.
    const candidates = sized.map((file) => ({ id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`, file, category: detectCategory(file), sourceFormat: extensionOf(file.name) }));
    let overflow = 0;
    let acceptedCount = 0;
    setUploads((current) => {
      const room = Math.max(0, MAX_FILES - current.length);
      const accepted = candidates.slice(0, room);
      overflow = candidates.length - accepted.length;
      acceptedCount = accepted.length;
      return accepted.length ? [...current, ...accepted] : current;
    });
    if (candidates.length) {
      setTargetFormats((prev) => {
        const merged = { ...prev };
        for (const item of candidates) {
          if (!(item.id in merged)) merged[item.id] = defaultTarget(item.category, item.sourceFormat);
        }
        return merged;
      });
      // Appending must not invalidate already-converted results for
      // untouched files; only progress/zip feedback resets.
      setProgress(0);
      setZipNotice(null);
    }
    void acceptedCount;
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

  /** Move focus to the next row (or the add button) when a focused row is removed. */
  const focusAfterRemoval = (removedId: string) => {
    const remaining = uploads.filter((item) => item.id !== removedId);
    const removedIndex = uploads.findIndex((item) => item.id === removedId);
    const next = remaining[removedIndex] ?? remaining[remaining.length - 1];
    if (next) rowRefs.current.get(next.id)?.focus();
    else inputRef.current?.click();
  };

  const removeUpload = (id: string) => {
    const hadFocus = document.activeElement === rowRefs.current.get(id);
    outputsRef.current.filter((output) => output.id === id).forEach((output) => output.url && URL.revokeObjectURL(output.url));
    setOutputs((current) => current.filter((output) => output.id !== id));
    setUploads((current) => current.filter((item) => item.id !== id));
    setTargetFormats((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setNotice(null);
    if (hadFocus) requestAnimationFrame(() => focusAfterRemoval(id));
  };

  const markOutputDownloaded = (id: string) => {
    setOpenedOutputIds((current) => ({ ...current, [id]: true }));
  };

  const changeTarget = (id: string, format: string) => {
    setTargetFormats((current) => ({ ...current, [id]: format }));
    releaseOutputs();
    setOutputs([]);
    setNotice(null);
    setZipNotice(null);
  };

  const applyFormatToAll = (format: string) => {
    setTargetFormats((current) => Object.fromEntries(uploads.map((item) => [item.id, categoryMeta[item.category].formats.includes(format) ? format : current[item.id] ?? defaultTarget(item.category, item.sourceFormat)])));
    releaseOutputs();
    setOutputs([]);
    setNotice(null);
    setZipNotice(null);
  };

  const convertOne = async (item: UploadItem, qualityValueForRun: number): Promise<OutputItem> => {
    const target = targetFor(item, targetFormats);
    const out = `${baseNameOf(item.file.name)}.${target.toLowerCase()}`;
    const info = formatEntry(item.category, target, item.sourceFormat);

    if (info.engine === "same-format-copy") {
      const copy = item.file.slice(0, item.file.size, item.file.type || "application/octet-stream");
      return { id: item.id, name: out, size: copy.size, url: URL.createObjectURL(copy), blob: copy, status: "ready", sourceName: item.file.name, targetFormat: target };
    }
    if (info.engine === "browser-image") {
      try {
        const blob = await convertImage(item.file, target, qualityValueForRun);
        return { id: item.id, name: out, size: blob.size, url: URL.createObjectURL(blob), blob, status: "ready", sourceName: item.file.name, targetFormat: target };
      } catch {
        return {
          id: item.id,
          name: out,
          size: 0,
          status: "failed",
          sourceName: item.file.name,
          targetFormat: target,
          reason: `${item.sourceFormat} could not be decoded in this browser. Try a JPG, PNG, or WEBP source, or convert it with the worker queue.`,
        };
      }
    }
    return {
      id: item.id,
      name: out,
      size: 0,
      status: "queued",
      sourceName: item.file.name,
      targetFormat: target,
      reason: `${categoryMeta[item.category].label} conversion to ${target} needs the ${engineLabel(info.engine).toLowerCase()} — it is queued, not converted in your browser.`,
    };
  };

  const handleConvert = async (onlyId?: string) => {
    if (!uploads.length || isConverting) return;
    const batch = onlyId ? uploads.filter((item) => item.id === onlyId) : uploads;
    if (!batch.length) return;
    if (!onlyId) releaseOutputs();
    else outputsRef.current.filter((output) => output.id === onlyId).forEach((output) => output.url && URL.revokeObjectURL(output.url));
    setIsConverting(true);
    setBatchSize(batch.length);
    setOutputs((current) => (onlyId ? current.filter((output) => output.id !== onlyId) : []));
    setNotice(null);
    setZipNotice(null);
    setProgress(0);
    const startedAt = Date.now();
    const nextOutputs: OutputItem[] = [];

    for (const [index, item] of batch.entries()) {
      setConvertingId(item.id);
      nextOutputs.push(await convertOne(item, qualityValue[quality]));
      setProgress(Math.round(((index + 1) / batch.length) * 100));
    }

    await wait(Math.max(0, MIN_PROGRESS_MS - (Date.now() - startedAt)));
    setConvertingId(null);
    setIsConverting(false);

    if (onlyId) {
      setOutputs((current) => {
        const merged = [...current.filter((output) => output.id !== onlyId), ...nextOutputs];
        const order = new Map(uploads.map((item, i) => [item.id, i]));
        return merged.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      });
      const failed = nextOutputs.filter((output) => output.status === "failed").length;
      const queued = nextOutputs.filter((output) => output.status === "queued").length;
      setNotice(
        failed
          ? { tone: "warn", text: `${plural(failed, "file")} could not be converted. See the result below for what to try next.` }
          : queued
            ? { tone: "warn", text: `${plural(queued, "file")} queued for the worker. Browser-ready files in this batch are unaffected.` }
            : { tone: "info", text: "Conversion complete. Your file is ready to download." },
      );
      return;
    }

    setOutputs(nextOutputs);
    const queued = nextOutputs.filter((output) => output.status === "queued").length;
    const failed = nextOutputs.filter((output) => output.status === "failed").length;
    const ready = nextOutputs.filter((output) => output.status === "ready").length;
    if (failed) {
      setNotice({ tone: "warn", text: `${plural(ready, "file")} ready. ${plural(failed, "file")} failed — open the result to see why, then retry.` });
    } else if (queued) {
      setNotice({ tone: ready ? "info" : "warn", text: `${plural(ready, "file")} ready to download. ${plural(queued, "file")} need the worker-backed conversion processor before they can be downloaded.` });
    } else {
      setNotice({ tone: "info", text: "Conversion complete. Every file has a downloadable result." });
    }
  };

  const downloadZip = async () => {
    if (!readyOutputs.length || zipping) return;
    setZipping(true);
    setZipNotice(null);
    try {
      const zip = new JSZip();
      const used = new Map<string, number>();
      for (const output of readyOutputs) {
        let name = output.name;
        const count = used.get(name) ?? 0;
        if (count > 0) {
          const dot = name.lastIndexOf(".");
          name = dot > 0 ? `${name.slice(0, dot)} (${count + 1})${name.slice(dot)}` : `${name} (${count + 1})`;
        }
        used.set(output.name, count + 1);
        zip.file(name, output.blob!);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "convertio-results.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setZipNotice(`Downloaded ${plural(readyOutputs.length, "file")} as convertio-results.zip.`);
    } catch {
      setZipNotice("The ZIP could not be created in this browser. Download each file individually instead.");
    } finally {
      setZipping(false);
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
    setZipNotice(null);
  };

  const resultsTitle = readyCount === outputs.length ? "Your files are ready." : readyCount ? "Some files are ready." : "Your files are queued.";
  const convertLabel = isConverting ? "Converting" : uploads.length ? `Convert ${plural(uploads.length, "file")}` : "Convert files";
  const steps = ["Upload", "Choose format", "Download"];
  const presetFormats = Array.from(new Set(CATEGORIES.flatMap((category) => categoryMeta[category].formats))).slice(0, 24);

  const itemStatus = (item: UploadItem): { mark: "pending" | "running" | "done" | "failed"; label: string } => {
    if (convertingId === item.id) return { mark: "running", label: `Converting to ${targetFor(item, targetFormats)}` };
    const output = outputs.find((entry) => entry.id === item.id);
    if (output?.status === "ready") return { mark: "done", label: "Ready" };
    if (output?.status === "failed") return { mark: "failed", label: "Failed" };
    if (output?.status === "queued") return { mark: "pending", label: "Queued for worker" };
    return { mark: "pending", label: "Ready to convert" };
  };

  return (
    <main className="convert-app">
      <header className="convert-header">
        <div className="convert-header__inner">
          <Logo />
          <nav className="convert-nav" aria-label="Main navigation">
            {navItems.map((item) => <a key={item.id} href={`#${item.id}`} className={activeSection === item.id ? "is-active" : ""} aria-current={activeSection === item.id ? "location" : undefined}>{item.label}</a>)}
          </nav>
          <div className="convert-header__actions">
            <Button type="button" className="header-signin" data-shadcn onClick={() => setLocation("/login")}>
              <LogIn data-icon="inline-start" aria-hidden="true" /> Sign in
            </Button>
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

        <Card className="workspace-card">
            <CardHeader className="workspace-card__header !p-0">
              <CardTitle><h2 className="contents">What would you like to convert?</h2></CardTitle>
              <span className="workspace-count" aria-live="polite">{uploads.length ? `${plural(uploads.length, "file")} selected` : `Up to ${MAX_FILES} files`}</span>
            </CardHeader>
            <CardDescription className="sr-only">Upload up to {MAX_FILES} files, choose an output format beside each one, convert, and download.</CardDescription>

            <CardContent className="!p-0">
              <SpotlightCard
                theme="light"
                spotlightColor="var(--lime)"
                intensity={0.35}
                spotlightSize={260}
                softness={0.85}
                borderGlow={0.7}
                proximity={0}
                className="spotlight-shell !p-0 !shadow-none"
                style={{ background: "transparent", boxShadow: "none" }}
              >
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
                      const Icon = categoryIcon[item.category];
                      const selectedTarget = targetFor(item, targetFormats);
                      const status = itemStatus(item);
                      const output = outputs.find((entry) => entry.id === item.id);
                      return (
                        <li
                          className="file-row"
                          key={item.id}
                          tabIndex={0}
                          ref={(node) => {
                            if (node) rowRefs.current.set(item.id, node);
                            else rowRefs.current.delete(item.id);
                          }}
                          aria-label={`${item.file.name}, ${status.label}`}
                        >
                          <div className="file-row__icon"><Icon size={18} aria-hidden="true" /></div>
                          <div className="file-row__name">
                            <strong title={item.file.name}>{truncateMiddle(item.file.name)}</strong>
                            <span className="file-row__meta">
                              <span>{item.sourceFormat} <i aria-hidden="true">•</i> {formatBytes(item.file.size)} <i aria-hidden="true">•</i> {categoryMeta[item.category].label}</span>
                              <span className="file-row__status">
                                <StatusMark status={status.mark} size={16} strokeWidth={2} strike={false} color="var(--lime-ink)" doneColor="var(--lime-ink)" errorColor="var(--danger)" aria-hidden="true" />
                                {status.label}
                              </span>
                            </span>
                          </div>
                          <div className="file-row__target">
                            <label htmlFor={`target-${item.id}`}>Output</label>
                            <div id={`target-${item.id}`}>
                              <FormatPicker item={item} value={selectedTarget} disabled={isConverting} onChange={(format) => changeTarget(item.id, format)} />
                            </div>
                          </div>
                          {output?.status === "failed" ? (
                            <Button type="button" variant="outline" size="sm" onClick={() => handleConvert(item.id)} disabled={isConverting} aria-label={`Retry converting ${item.file.name}`}>
                              <RotateCcw data-icon="inline-start" aria-hidden="true" /> Retry
                            </Button>
                          ) : null}
                          <button className="file-row__remove" type="button" onClick={() => removeUpload(item.id)} disabled={isConverting} aria-label={`Remove ${item.file.name}`}><X size={16} /></button>
                        </li>
                      );
                    })}
                    <li className="file-list__footer">
                      <Button type="button" variant="link" className="add-more !p-0" onClick={() => inputRef.current?.click()} disabled={isConverting || uploads.length >= MAX_FILES}>
                        <Plus data-icon="inline-start" aria-hidden="true" /> {uploads.length >= MAX_FILES ? "Batch is full" : "Add more files"}
                      </Button>
                      <span className="batch-tip">Each row has its own output format.</span>
                    </li>
                  </ul>
                )}
              </div>
              </SpotlightCard>

              <FieldGroup className="conversion-options !gap-0">
                <Field>
                  <FieldLabel>Per-file output formats</FieldLabel>
                  <p className="option-note">Choose a different target in every row. Mixed batches are supported without splitting the upload.</p>
                  <div className="format-actions">
                    <span className="format-actions__label" id="preset-label">Apply to compatible files</span>
                    <Select
                      value={presetValue || undefined}
                      disabled={!uploads.length || isConverting}
                      onValueChange={(format) => {
                        if (format) applyFormatToAll(format);
                        setPresetValue("");
                      }}
                    >
                      <SelectTrigger aria-labelledby="preset-label" aria-label="Apply one output format to compatible files" className="w-[190px]">
                        <SelectValue placeholder="Choose preset…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Output formats</SelectLabel>
                          {presetFormats.map((format) => <SelectItem key={format} value={format}>{format}</SelectItem>)}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </Field>
                <Field>
                  <FieldLabel id="quality-label">Image quality</FieldLabel>
                  <ToggleGroup
                    aria-labelledby="quality-label"
                    type="single"
                    value={quality}
                    onValueChange={(value) => value && setQuality(value as Quality)}
                    disabled={!imageTargetsInBatch || isConverting}
                    aria-label="Image quality"
                    variant="outline"
                  >
                    {(Object.keys(qualityLabel) as Quality[]).map((key) => (
                      <ToggleGroupItem key={key} value={key}>{qualityLabel[key]}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  <small>{imageTargetsInBatch ? "Applies to JPG and WEBP image outputs." : "Quality applies when a file is converted to JPG or WEBP."}</small>
                </Field>
              </FieldGroup>

              {isConverting && (
                <div className="progress-box" role="status" aria-live="polite">
                  <div className="progress-box__top">
                    <span><LoaderCircle size={16} className="spin" aria-hidden="true" /> Converting your files</span>
                    <b>{progress}%</b>
                  </div>
                  <Progress value={progress} aria-label="Conversion progress" className="mt-3" />
                  <p>{plural(Math.round((progress / 100) * batchSize), "file")} of {batchSize} done</p>
                </div>
              )}
            </CardContent>

            <CardFooter className="workspace-card__footer !p-0">
              <Button type="button" variant="ghost" onClick={clearAll} disabled={(!uploads.length && !outputs.length) || isConverting}>Clear all</Button>
              <Button type="button" className="convert-button" data-shadcn onClick={() => handleConvert()} disabled={!uploads.length || isConverting} aria-busy={isConverting}>
                <span>{convertLabel}</span>
                {isConverting ? <Spinner data-icon="inline-end" aria-hidden="true" /> : <ArrowRight data-icon="inline-end" aria-hidden="true" />}
              </Button>
            </CardFooter>
        </Card>

        {notice && (
          <div className="mt-4" role="status" aria-live="polite">
            <Alert variant={notice.tone === "warn" ? "destructive" : "default"}>
              {notice.tone === "warn" ? <AlertCircle aria-hidden="true" /> : <Check aria-hidden="true" />}
              <AlertTitle>{notice.tone === "warn" ? "Heads up" : "Done"}</AlertTitle>
              <AlertDescription>{notice.text}</AlertDescription>
            </Alert>
          </div>
        )}

        {outputs.length > 0 && (
          <Card className="results-card mt-5">
            <div ref={resultsRef} tabIndex={-1} aria-labelledby="results-title">
            <CardHeader className="results-card__header !p-0">
              <CardTitle><h2 id="results-title" className="contents">{resultsTitle}</h2></CardTitle>
              {readyCount > 0 && <span className="results-check"><Check size={15} aria-hidden="true" /> {readyCount} ready</span>}
            </CardHeader>
            <CardDescription className="sr-only">Converted files with individual download actions.</CardDescription>
            <CardContent className="!p-0">
              <ul className="result-list">
                {outputs.map((output, index) => {
                  const markStatus = output.status === "ready" ? "done" : output.status === "failed" ? "failed" : "pending";
                  return (
                    <li className={`result-row is-${output.status}`} key={output.id} style={{ ["--i" as string]: index }}>
                      <div className="result-row__icon">
                        <StatusMark status={markStatus} size={18} strokeWidth={2} strike={false} color="var(--lime-ink)" doneColor="var(--lime-ink)" errorColor="var(--danger)" aria-hidden="true" />
                      </div>
                      <div className="result-row__name">
                        <strong title={output.name}>{truncateMiddle(output.name)}</strong>
                        <span className="result-row__status">
                          {output.status === "ready" ? `${formatBytes(output.size)} • ${output.targetFormat} output from ${output.sourceName}` : output.reason}
                        </span>
                      </div>
                      {output.status === "failed" ? (
                        <Button type="button" variant="outline" size="sm" onClick={() => handleConvert(output.id)} disabled={isConverting} aria-label={`Retry converting ${output.sourceName}`}>
                          <RotateCcw data-icon="inline-start" aria-hidden="true" /> Retry
                        </Button>
                      ) : output.url ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="download-button"
                          onClick={() => {
                            markOutputDownloaded(output.id);
                            const link = document.createElement("a");
                            link.href = output.url!;
                            link.download = output.name;
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                          }}
                          aria-label={`Download ${output.name}`}
                        >
                          {openedOutputIds[output.id] ? <ExternalLink data-icon="inline-start" aria-hidden="true" /> : <ArrowDownToLine data-icon="inline-start" aria-hidden="true" />}
                          {openedOutputIds[output.id] ? "Download again" : "Download"}
                        </Button>
                      ) : (
                        <span className="queued-label"><Clock3 size={13} aria-hidden="true" /> Worker queue</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {readyOutputs.length > 1 && (
                <div className="batch-actions mt-5">
                  <Button type="button" onClick={downloadZip} disabled={zipping || isConverting} aria-busy={zipping}>
                    {zipping ? <Spinner data-icon="inline-start" aria-hidden="true" /> : <ArrowDownToLine data-icon="inline-start" aria-hidden="true" />}
                    {zipping ? "Preparing ZIP…" : `Download all ${readyOutputs.length} as ZIP`}
                  </Button>
                  <span className="text-sm text-muted-foreground">Only ready files are included. Queued files stay out until a worker converts them.</span>
                </div>
              )}
              {zipNotice && <p className="mt-3 text-sm" role="status" aria-live="polite">{zipNotice}</p>}
            </CardContent>
            </div>
          </Card>
        )}

        {uploads.length === 0 && outputs.length === 0 && (
          <div className="mt-5">
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon"><UploadCloud aria-hidden="true" /></EmptyMedia>
                <EmptyTitle>No files yet</EmptyTitle>
                <EmptyDescription>Drop files above or browse from your device. Each file gets its own output format, status, and download.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" onClick={() => inputRef.current?.click()}>
                  <Plus data-icon="inline-start" aria-hidden="true" /> Browse files
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        )}
      </section>

      <section id="formats" className="formats-section convert-container">
        <div className="formats-heading">
          <div>
            <h2>One workspace.<br /><em>{CATALOG_FORMATS.length} formats in the catalog.</em></h2>
            <p>Browse the full catalog across images, audio, archives, text, video, and more. Only {BROWSER_SUPPORTED_FORMATS.length} outputs convert in your browser today — {BROWSER_SUPPORTED_FORMATS.join(", ")} — plus same-format copies. Everything else queues honestly for a worker.</p>
          </div>
          <span className="catalog-badge">{CATALOG_FORMATS.length} formats in catalog</span>
        </div>
        <div className="category-grid">
          {(Object.entries(categoryMeta) as [Category, CategoryMeta][]).map(([key, meta]) => {
            const Icon = categoryIcon[key];
            const browserCount = meta.formats.filter((format) => BROWSER_IMAGE_OUTPUTS.has(format)).length;
            return (
              <article className="category-card" key={key}>
                <Icon size={19} aria-hidden="true" />
                <h3>{meta.label}</h3>
                <p>{meta.formats.slice(0, 9).join("  /  ")}</p>
                <span className="category-card__more">
                  {meta.formats.length - 9} more formats
                  {browserCount > 0 ? ` • ${browserCount} in-browser` : " • worker queue"}
                </span>
              </article>
            );
          })}
        </div>
      </section>

      <section id="how-it-works" className="how-section convert-container">
        <div className="how-section__copy"><h2>Less friction.<br /><em>More done.</em></h2><p>Convert.io keeps file compatibility out of your way. Import a mixed batch, set the output beside each file, then download every result that is ready.</p></div>
        <ol className="how-steps"><li><span>01</span><b>Upload</b><p>Drop one file or a batch into the workspace.</p></li><li><span>02</span><b>Choose per file</b><p>Set a specific target format beside every imported file.</p></li><li><span>03</span><b>Download</b><p>Get browser-ready outputs now, download them singly or as a ZIP, and see worker-queued items at a glance.</p></li></ol>
      </section>

      <footer className="convert-footer convert-container"><Logo /><span>Convert.io / file compatibility, simplified.</span><span>Private by default <span className="footer-lime" aria-hidden="true">•</span> 2026</span></footer>
    </main>
  );
}
