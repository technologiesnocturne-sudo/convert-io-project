# Convert.io Changes

## 2026-12-20

### Completed

- Added dependency-free Express security headers.
- Disabled Express technology disclosure.
- Replaced the previous 50 MB JSON/urlencoded body limits with bounded API limits appropriate for the current browser-side converter.
- Added rate limiting to OAuth and tRPC routes.
- Added tests for headers and 429 behavior.
- Added `architecture.md`, `audit.md`, and `security.md`.
- Verified `pnpm check`, `pnpm test` (8 tests), and `pnpm build`.
- Upgraded the direct dependency set and regenerated `pnpm-lock.yaml`.
- Added patched pnpm workspace overrides for `body-parser`, `path-to-regexp`, `proxy-addr`, and `qs`.
- Updated the shared chart component for Recharts 3 compatibility.
- Verified `pnpm audit --prod` with 0 vulnerabilities across 400 production dependencies.

### Not yet implemented

- Server-side conversion worker and multipart upload endpoint.
- Full format conversion for the expanded catalog.
- Server-side upload validation, archive safety, timeouts, cleanup, and authenticated artifact downloads.
- Distributed rate limiting for multi-instance deployment.

## 2026-12-23 — shadcn / React Bits / Impeccable integration

### Completed

- Cloned `technologiesnocturne-sudo/convert-io-project` via the GitHub
  connector and reviewed it against the uploaded engineering package.
- Wired the already-installed shadcn/ui set (53 components) into the
  workspace: semantic tokens bridged to the Liquid Archive palette in
  `index.css` (they were previously undefined, so components rendered
  unstyled), and Home now composes `Card`, `Button`, `Select`,
  `Popover`+`Command`, `Drawer`, `Alert`, `Badge`, `Progress`, `Empty`,
  `Field`, `ToggleGroup`, and `Spinner` instead of raw controls.
- Added the `@react-bits` registry and installed the two spec-pinned
  components (`StatusMark-TS-TW`, `SpotlightCard-TS-TW`) plus `motion`
  and `jszip`. SpotlightCard is token-themed and fine-pointer gated via
  `scripts/patch-react-bits.py`; StatusMark drives per-file status.
- Centralized formats in `client/src/lib/formats.ts` with engine +
  availability per format. Fixed the catalog count: the UI claimed 312
  formats; the registry lists 151 entries / 144 unique extensions.
- Per-file states are now real: idle → converting (StatusMark arc) →
  ready / queued / failed, with retry for failures, focus-safe removal,
  and ZIP download of ready files only.
- Added `PRODUCT.md` (Impeccable init, inferred-from-repo) and
  `DESIGN.md` (incumbent system record). Uploaded `design.md` indigo
  palette intentionally not adopted over the shipped Liquid Archive.

### Not yet implemented (unchanged)

- Server conversion worker, multipart upload endpoint, server-side
  validation/cleanup/authenticated downloads (see architecture.md).
- Conversion beyond browser JPG/JPEG/PNG/WEBP + same-format copies.

## 2026-12-23 — Code review fixes (post-integration)

Reviewed commit 934ee38 and fixed:

- Mobile format picker trigger now opens the bottom-sheet Drawer
  (previously inert on mobile — controlled `open` was never set).
- `addFiles` computes batch room via functional update (no stale
  `uploads` closure can exceed the 10-file cap) and no longer clears
  existing conversion results when appending files.
- Single-file retry revokes the replaced output's object URL;
  removing a file also drops and revokes its output.
- Progress text uses the actual batch size (correct during retries).
- Preset format Select is controlled and resets, so re-selecting the
  same preset fires again.
- Results focus only on first appearance (no focus theft on retry).
- SpotlightCard scoped to the upload zone only (design.md §10G),
  not the whole workspace card.
- Removed unused Dialog imports; invalid `htmlFor` on ToggleGroup
  replaced with `aria-labelledby`; `truncateMiddle` tail guard.
- Verified: `pnpm check`, `pnpm test` (14/14), `pnpm build`, and
  desktop/mobile renders at 1440×900 and 390×844.
