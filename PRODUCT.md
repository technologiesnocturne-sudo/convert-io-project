# Product

<!-- impeccable:product-schema 1 -->

> Status: inferred from repository evidence (`plan.md`, `architecture.md`,
> `security.md`, `audit.md`, `CHANGES.md`, `TODO.md`, and the uploaded
> engineering package) on 2026-12-23. No interview round was run in this
> session; revisit and confirm with the product owner before treating any
> item below as locked. Facts the repo does not support are marked
> explicitly undecided rather than invented.

## Platform

web

## Users

People who need to change a file from one format to another without
learning desktop software: knowledge workers, creators, and small teams
handling mixed batches of images, documents, audio, video, spreadsheets,
archives, fonts, and ebooks. Primary situation: a user lands with files
in hand and a single job — convert these files, to these formats, now —
often on a phone. *(Inferred from `plan.md` scope and the Home workspace;
persona detail beyond this is undecided.)*

## Product Purpose

Convert.io is a multi-file conversion workspace. A user imports a batch,
chooses a **different output format beside every file**, converts what
the browser can process immediately, and downloads each ready result.
Mixed batches stay together: a JPG can become WEBP while a text file
becomes PDF in the same upload. Success means the user can convert files
effortlessly on desktop and mobile without needing instructions
(uploaded `design.md`, §19).

## Positioning

One batch, a different output for every file, with honest per-file
status: browser-converted files download immediately, and everything
else is visibly queued for a worker instead of being presented as
completed. The mechanism neighbors cannot truthfully copy cheaply is
that honesty — no fake progress, no advertised format that has not been
implemented and tested (uploaded agentic prompt, Phase 9).

## Operating Context

- Web app (Vite/React client, Express/tRPC server, Drizzle/MySQL users,
  Manus OAuth) — see `architecture.md`.
- Conversion today is browser-side only: canvas image conversion for
  JPG/JPEG, PNG, and WEBP outputs when decoding succeeds, plus
  same-format downloadable copies. There is no server conversion worker
  or upload endpoint yet (`architecture.md`, `security.md`).
- Limits in force: 10 files per batch, 100 MB per file (client-side UX
  guard, not a security boundary).
- Mobile is a first-class surface: 320px phones through desktop, native
  file picker, touch targets ≥44px, no horizontal overflow.

## Capabilities and Constraints

Confirmed in the repo:

- Multi-file import via drag-and-drop and file picker, each file with
  its own output-format selector, status, removal, and download.
- Compatible-format preset that updates only rows supporting the format.
- Same-format selections produce downloadable copies so SVG, TIFF/TIF,
  AVIF, GIF, audio, archive, text, and video files keep a download path.
- Worker-backed conversions remain explicitly queued with the chosen
  target format and reason; they are not claimed complete.
- Manus OAuth sign-in (`/login`, Google/GitHub/email entry points) with
  state-nonce binding, security headers, bounded body parsers, and
  process-local rate limiting on OAuth/tRPC routes.
- `pnpm check`, `pnpm test` (8 tests), `pnpm build`, and
  `pnpm audit --prod` (0 vulnerabilities) pass on the current tree.

Explicitly not yet true (do not advertise as done):

- Server-side conversion worker and multipart upload endpoint.
- Full conversion for the expanded catalog (audio, video, archive,
  text, font, ebook conversions beyond the browser image subset).
- Server-side upload validation, magic-byte checks, archive-bomb
  protection, conversion timeouts, temp-file cleanup, authenticated
  artifact downloads.
- Distributed rate limiting for multi-instance deployment.
- Password accounts/password reset (OAuth only; no local password DB).

Undecided (needs owner input): pricing, accounts/history sync promises,
whether the one-year `SameSite=None` session stands, and which catalog
formats the eventual worker will genuinely support first.

## Brand Commitments

- Name: Convert.io. Voice: precise, quiet, utility-first — "Convert
  files. Keep moving." Privacy is a product claim ("Files are processed
  securely and deleted after conversion") and must stay true as the
  worker lands.
- Incumbent visual identity ("Liquid Archive" per `plan.md`): graphite
  ink on warm paper, acid-lime reserved for actions/completed/focus,
  Space Grotesk display type, IBM Plex Mono for metadata. Refinement
  work preserves this identity; see `DESIGN.md`.
- Binding references: Motion Primitives motion concepts (spring-based,
  restrained), uploaded `design.md` §10 (only `StatusMark` and
  `SpotlightCard` from React Bits; no WebGL backgrounds, no cursor
  effects, no character-by-character text animation).

## Evidence on Hand

- Repository docs: `plan.md`, `architecture.md`, `security.md`,
  `audit.md`, `CHANGES.md`, `TODO.md`, `README.md`.
- Uploaded engineering package (2026-12-23): agentic prompt (10 phases),
  full `design.md` specification, `CHANGES.md` gaps (multi-file,
  SVG/TIFF/AVIF/GIF, audio/ZIP/text/video/font audits).
- Verified locally this session: `pnpm check` and `pnpm test` green on
  the cloned tree before changes.
- Absent and not to be fabricated: user research, testimonials, usage
  metrics, pricing, conversion success rates, real-device test results.

## Product Principles

1. Functionality before decoration; the next action is always obvious.
2. Honest status over complete-looking UI — never fake progress or
   claim an unimplemented format works.
3. Each file is independent: its own format, status, error, and download.
4. Mobile-first and accessible by default (WCAG 2.2 AA target,
   reduced-motion support, keyboard and screen-reader parity).
5. Treat every uploaded file as untrusted input; frontend validation is
   UX, never the security boundary.

## Accessibility & Inclusion

WCAG 2.2 AA is the stated target (uploaded `design.md` §16): keyboard
navigation, visible focus, semantic HTML, screen-reader announcements
for conversion status, sufficient contrast, non-color status indicators,
and `prefers-reduced-motion` support. Status always pairs an icon with
text, never color alone.
