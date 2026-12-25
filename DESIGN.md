# Convert.io — Design System (DESIGN.md)

> Source of truth for visual and interaction decisions, recorded from the
> incumbent implementation (`client/src/index.css`, `client/src/pages/Home.tsx`,
> `Login.tsx`, `NotFound.tsx`) and the uploaded design specification.
> Refinement preserves this identity; a redesign replaces it deliberately
> and updates this file. Product truth lives in `PRODUCT.md`.

## 1. Design philosophy

Convert.io should feel like a modern, premium productivity application:
simplicity, speed, reliability, precision, security, ease of use. The
primary objective is effortless file conversion — upload, configure,
convert, download — without unnecessary navigation or confusion.

Principles: functionality before decoration; clear hierarchy; minimal
cognitive load; consistent component behaviour; purposeful animation;
mobile-first responsiveness; accessibility by default.

## 2. Visual direction — "Liquid Archive"

High-contrast, nearly monochrome system with acid-lime status accents
and oversized typography (`plan.md`). Clean minimal layouts, one subtle
accent light on the upload zone, refined typography, smooth transitions,
carefully layered surfaces, consistent radii, restrained effects. No
gradient text, no gradient page backgrounds. Motion Primitives
(https://motion-primitives.com/) is the motion reference, not a look to
copy; Convert.io keeps its own brand identity.

## 3. Colour system

Incumbent tokens (`client/src/index.css` `:root`) are authoritative.
The uploaded spec's indigo palette (`#4F46E5`) was **not** adopted: the
shipped product already committed to Liquid Archive, and refinement
preserves the incumbent identity.

| Token | Value | Usage |
|---|---|---|
| `--ink` | `#101310` | Headings, dark hero/login surfaces |
| `--paper` | `#F4F5EF` | Main background |
| `--panel` | `#FFFFFF` | Cards and panels |
| `--lime` | `#C7FF4A` | Primary actions, completed fills, selection |
| `--lime-dark` | `#769B2C` | Decorative strokes/fills only (fails text contrast) |
| `--lime-ink` | `#4F6E14` | Lime for text/icons on light surfaces (≥4.5:1) |
| `--lime-tint` | `#F0F8DC` | Success/info tint |
| `--muted` | `#5D665C` | Supporting text (5.4:1 on paper) |
| `--muted-2` | `#667065` | Quietest passing text |
| `--line` / `--line-strong` | `#DDE2D8` / `#B9C3B5` | Borders, dividers |
| `--warn-ink` / `--warn-tint` | `#8A3F12` / `#FDF1E8` | Warnings |
| `--danger` | `#A24C42` | Errors |

Text tokens must reach 4.5:1 and control boundaries 3:1 against both
Background and Surface; recheck on any change. Selection, caret,
scrollbars, and focus rings are themed from these tokens. No dark mode
(the app forces light; `ThemeProvider defaultTheme="light"`).

### shadcn semantic token bridge

shadcn/ui components use semantic tokens. They are mapped onto the
palette above in `index.css` (`:root` bridge + `@theme inline` for
Tailwind v4): `--background`, `--foreground`, `--card`, `--popover`,
`--primary` (= lime), `--primary-foreground` (= ink), `--secondary`,
`--muted`/`--muted-foreground`, `--accent`, `--destructive`, `--border`,
`--input` (`#7C8798`, the spec's control border), `--ring` (`#4F6E14`),
`--radius` (6px). Components consume semantic utilities
(`bg-primary`, `text-muted-foreground`); never raw palette values and
never manual `dark:` overrides.

## 4. Typography

Space Grotesk (display/headings) + IBM Plex Mono (metadata, formats,
progress, labels) via Google Fonts in `client/index.html`; system
fallbacks in `--font-ui`/`--font-mono`. The uploaded spec suggests
Geist Sans "if the app already ships a different sans, keep it" — the
incumbent fonts are kept. Tabular numerals for sizes, percentages, and
counts. Hero 52–92px desktop / ~50–72px mobile (`clamp`), section
headings 38–58px, card headings 18–24px, body 14–16px, supporting
11–14px mono. Headings line-height ~0.94–1.2, body 1.5–1.65. Form
controls ≥16px on mobile to stop iOS focus zoom.

## 5. Layout

4px spacing scale (4/8/12/16/24/32/48/64). Desktop: centered container
`min(1160px, 100% - 52px)`, header inner 1220px. Mobile: full width,
15–19px padding, single column, no horizontal scroll. Central
workbench, not a dashboard grid. Signature elements: lime step rail,
compact file rows with embedded output selector, sparse catalog.

## 6. Navigation

Desktop: logo, Convert / Formats / How it works (scroll-spy active
state), Sign in. Mobile (≤900px): compact header, menu toggle,
accessible dropdown nav. Sticky header, 76px (68px mobile).

## 7. Upload experience

Dashed drop zone with upload icon, heading, "browse from your device"
button, and limits hint (100 MB/file). States: default, drag-over
(solid lime-ink border + tint), uploading (`aria-busy`), has-files
(list replaces prompt), failed/invalid via notice + per-file states.
Native file picker is always available; drag-and-drop is enhancement
only, never required. On fine-pointer devices the zone carries the
React Bits `SpotlightCard` accent (see §10).

## 8. File conversion cards/rows

Every imported file gets its own row: category icon, middle-truncated
filename (extension stays visible; full name in `title`/SR label),
source format • size • category, per-file output selector, status,
remove, and retry when failed.

| State | Status text | Actions | SR announcement |
|---|---|---|---|
| Uploading/converting | Converting to {FORMAT} | Remove disabled | Polite: started |
| Ready to convert | Ready to convert | Choose format, Convert, Remove | Polite: file added |
| Converting (per file) | StatusMark running arc | — | — |
| Completed | {name} is ready | Download, Remove | Polite: ready |
| Failed | What went wrong + next step | Retry, Remove | Assertive: failure |
| Queued (worker) | Worker queue + reason | Remove | Polite |

Status pairs `StatusMark` glyph + text, never color alone. Percentage
shown only when measured; otherwise indeterminate. Focus moves to the
next row (or upload) when a focused row is removed. Layout animation
on add/remove; stagger 40ms capped at 240ms total.

## 9. Conversion controls

Per-file searchable grouped format picker (shadcn `Popover`+`Command`
on desktop, bottom-sheet `Drawer` on mobile) with availability badges
(Browser / Copy / Queue). Convert-all, compatible-format preset
(shadcn `Select`, updates only supporting rows), image-quality
`ToggleGroup` (High/Balanced/Smallest, JPG/WEBP only), individual
download, ZIP batch download of ready files only (JSZip), retry,
remove, clear all. All controls work by touch, keyboard, and pointer;
minimum 44px targets on coarse pointers.

## 10. Motion

Motion for React is the animation base (`motion` package;
`framer-motion` remains installed for starter components). Tokens:
`--ease-out: cubic-bezier(.16,1,.3,1)`; durations — button feedback
120–180ms, hover 150–200ms, dropdown 180–220ms, dialog 200–300ms,
file-card entrance 250–350ms, section reveal 350–500ms. Exits ~75% of
entrances; springs for layout only, no visible bounce. Reduced motion:
movement and stagger removed, instant state changes kept; content
visible by default so failed animations never blank a section. Never
animate the upload zone/file list on scroll; no scroll hijacking; no
cursor effects on touch.

### Landing sections (owner request, 2026-12-25)

- Catalog count counts up once when first seen (ease-in, 1.8s). It always
  ends on the registry's `CATALOG_FORMATS.length`.
- Every file type sits on a half wheel at the right edge of the Formats
  section, one card per category, turning clockwise; cards lean with the rim
  and shrink toward the back. At 900px and below, the cards instead glide left
  to right. Pauses on hover and with the pause button; a still grid under
  reduced motion. Cards have no border, shadow or separate fill. The section
  heading is 30–40px.
- Formats and How it works reveal on scroll with a deliberate **ease-in**
  (700ms) to build suspense. This is an exception to the ease-out default.
  Never applies to the upload zone or file list.

### React Bits (pinned by spec §10G — exactly two)

| Component | Use | Dependency | Rules applied |
|---|---|---|---|
| `StatusMark` | Card status glyph: idle ring → progress arc → check/cross | `motion` | Status text always beside it; `strike={false}`; failed state present; themed `--lime-ink`/`--danger`; built-in reduced-motion handling kept |
| `SpotlightCard` | Upload zone only | none | Fine pointers only (patched gate); themed from `--panel/--line/--lime` (patched `THEMES`); `proximity={0}` so it lights on hover/focus only |

Installed via the shadcn CLI (`@react-bits/StatusMark-TS-TW`,
`@react-bits/SpotlightCard-TS-TW`); local patches are scripted in
`scripts/patch-react-bits.py`. No WebGL backgrounds, no cursor effects,
no character-by-character text animation.

## 11. Mobile specification

Breakpoints: small 320–375, standard 376–430, large 431–600, tablet
601–1024, desktop 1025+. Single column, compact header, full-width
upload, vertically stacked file rows (selector full-width below name),
full-width primary actions, touch-friendly sheet picker, 44×44px
targets, no hover-dependent function, reduced animation cost.

## 12. Empty, error, success states

Empty: shadcn `Empty` ("No files yet" + browse action) when the batch
and results are empty; catalog/history empties explain the next step.
Errors: shadcn `Alert` (destructive for warnings) + per-file failed
rows naming problem and recovery; never stack traces. Success:
`StatusMark` done state, converted filename/size, immediate download,
ZIP feedback, restrained lime accents.

## 13. Accessibility

WCAG 2.2 AA: keyboard navigation, visible 2px focus rings (`--ring`),
semantic HTML, labels on every control, `aria-live` announcements for
notice/status changes, non-color status indicators, reduced-motion
support, accessible dialogs (titles on Dialog/Drawer), 4.5:1 text
contrast. Dialogs/dropdowns optimized for touch.

## 14. Component architecture

shadcn/ui primitives first (`Button`, `Card`, `Select`, `Popover`,
`Command`, `Drawer`, `Dialog`, `Alert`, `Badge`, `Progress`, `Empty`,
`Field`, `ToggleGroup`, `Spinner`); app components `Logo`,
`StatusMark`, `SpotlightCard`. Suggested names from the spec
(`AppHeader`, `UploadZone`, `FileConversionCard`, …) are realized
inline in `Home.tsx` for now; extract when a second surface needs them.
Format knowledge lives in `client/src/lib/formats.ts` (registry),
never duplicated in components.

## 15. Quality standards

Consistent spacing/typography/radii (control 4px, panel 6px);
predictable interaction; responsive; complete loading/empty/error
states; functional buttons only. Avoid excessive gradients,
glassmorphism, floating decoration, random animation, oversized empty
space, and decorative elements obstructing the workflow.

## 16. Final objective

Users convert files effortlessly on desktop and mobile without
instructions. Every visual decision improves usability, communicates
state, or strengthens identity — in that order.
