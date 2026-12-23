# Convert.io Engineering Audit

## Verification snapshot

- `pnpm check`: passed.
- `pnpm test`: passed, 8 tests across 3 test files.
- `pnpm build`: passed.
- `pnpm audit --prod`: passed with 0 vulnerabilities across 400 production dependencies.
- `npx fallow`: not run in this pass.

## Scores

| Area | Score | Rationale |
|---|---:|---|
| Code health | 74/100 | Clear React state flow and typed server boundaries; substantial starter/dead-code surface remains. |
| Security | 78/100 | OAuth state binding, security headers, limits, rate limits, and a clean production dependency audit are present; upload validation remains pending until a worker endpoint exists. |
| Performance | 70/100 | Client conversion avoids upload latency; large files and canvas work can still stress mobile devices. |
| UX/UI | 82/100 | Strong responsive Liquid Archive workspace with per-file targets and explicit queued states. |
| Mobile responsiveness | 80/100 | Responsive layouts and touch-sized controls exist; real-device download and file-picker testing remains. |
| Conversion reliability | 48/100 | Browser image subset is functional; most catalog entries are queued placeholders without a worker. |
| Production readiness | 67/100 | Dependency remediation is complete and checks pass; worker deployment, upload validation, and operational testing remain blockers. |

## Implemented in this pass

- Added baseline security response headers.
- Disabled Express `X-Powered-By` disclosure.
- Reduced JSON request bodies from 50 MB to 1 MB and URL-encoded bodies to 64 KB until a validated multipart endpoint exists.
- Added process-local rate limiting for OAuth callbacks and tRPC requests with standard rate-limit headers.
- Added unit coverage for the new security middleware.
- Added architecture and audit documentation.
- Upgraded the AWS SDK, tRPC, Axios, Drizzle ORM, MySQL2, NanoID, Zod, Recharts, Streamdown, and related transitive packages.
- Added pnpm workspace overrides for patched Express transitive dependencies: `body-parser`, `path-to-regexp`, `proxy-addr`, and `qs`.
- Updated the unused chart wrapper for Recharts 3 type compatibility.

## Critical remaining work

1. Implement the authenticated server conversion worker before advertising the full catalog as operational.
2. Add multipart upload validation, magic-byte detection, safe temporary storage, archive bomb protection, conversion timeouts, cleanup, and owner-scoped downloads.
3. Replace the process-local limiter with a shared store when deploying multiple instances.
4. Run end-to-end and real-device responsive tests, including mobile download behavior.
5. Remove or justify unused starter helpers and components.

## 2026-12-23 addendum — UI integration pass

- `pnpm check`: passed. `pnpm test`: passed (registry tests added).
  `pnpm build`: passed (see CHANGES.md).
- Findings fixed: shadcn semantic tokens were undefined (53 components
  unstyled); catalog claimed 312 formats vs 144 unique in the registry;
  non-image conversions had no failed state or retry path.
- `npx fallow`: still not run in this pass.

| Area | Score | Rationale |
|---|---:|---|
| Code health | 76/100 | Registry extracted and typed; Home still large; starter dead code remains. |
| Security | 78/100 | Unchanged server posture; no upload endpoint exists yet. |
| Performance | 70/100 | Spotlight gated to fine pointers; canvas work unchanged. |
| UX/UI | 86/100 | shadcn composition, real per-file states, ZIP download, honest counts. |
| Mobile responsiveness | 82/100 | Bottom-sheet format picker; real-device testing still pending. |
| Conversion reliability | 48/100 | Unchanged: browser image subset only; worker still required. |
| Production readiness | 67/100 | Unchanged blockers: worker, upload validation, e2e/device tests. |
