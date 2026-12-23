# Convert.io Architecture

## Current system

Convert.io is a Vite/React client with an Express server, tRPC API, Manus OAuth, Drizzle/MySQL user persistence, and managed storage helpers. The primary conversion workflow currently lives in `client/src/pages/Home.tsx` and is intentionally browser-side.

The client accepts up to ten files at 100 MB per file, keeps an independent target format per upload, performs browser canvas conversion for JPG/JPEG, PNG, and WEBP outputs when decoding succeeds, and creates same-format downloadable copies. Other formats are represented honestly as queued worker work; there is no server conversion worker or upload endpoint in this repository.

## Request flow

1. The browser loads the Vite application and public Manus runtime configuration.
2. Users select or drop files locally; files do not currently leave the browser for conversion.
3. React state tracks each file, category, target format, conversion result, and download URL.
4. Public tRPC procedures use the shared Express context. Authenticated procedures resolve the Manus session cookie or preview bearer fallback.
5. OAuth callback state is bound to a one-time host-only nonce cookie before a session JWT is issued.
6. Drizzle persists the authenticated user when a database is configured.

## Security boundary

The Express server now disables `X-Powered-By`, applies baseline security headers, limits JSON and URL-encoded request bodies, and rate-limits OAuth and tRPC routes. The limiter is process-local and must be replaced with a shared store before horizontal scaling.

## Recommended worker architecture

Add a separate, authenticated multipart conversion endpoint or queue producer. Validate file size, extension, MIME type, magic bytes, archive structure, and filename before writing to an isolated temporary directory. Run format-specific workers with timeouts and resource limits, using `ffmpeg` for audio/video, `fontTools` for fonts, and dedicated image/document/archive libraries as deployment permits. Persist only job metadata and an owner-scoped output key; never expose raw storage keys without authorization.

The browser should submit one job per file, poll or subscribe to each job independently, and download only completed artifacts. Batch download should assemble completed outputs server-side or in the browser without treating incomplete jobs as successful.

## 2026-12-23 UI integration

The client now composes shadcn/ui primitives (new-york style, Radix base)
themed through semantic tokens bridged to the Liquid Archive palette in
`client/src/index.css`, plus two React Bits components (`StatusMark` for
per-file status glyphs, `SpotlightCard` on the upload zone, fine-pointer
only). Format knowledge is centralized in `client/src/lib/formats.ts`:
each format records its engine and availability, and only browser image
outputs (JPG/JPEG/PNG/WEBP) plus same-format copies are downloadable
today; everything else is queued for the worker described above. Ready
results can be bundled client-side into a ZIP (JSZip) containing ready
files only. `PRODUCT.md` and `DESIGN.md` record product truth and the
design system for Impeccable workflows.
