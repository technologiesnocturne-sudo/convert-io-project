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
