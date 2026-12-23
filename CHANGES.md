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
