# Convert.io Security

## Current controls

- Manus OAuth only; there is no local password database or password-reset flow.
- OAuth callback requires a state nonce matching the `__Host-oauth_state` cookie.
- Session JWTs are signed with the server-only Manus secret and bound to the project ID.
- Server responses include `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Resource-Policy`.
- Express body parsers are bounded at 1 MB for JSON and 64 KB for URL-encoded requests.
- OAuth and tRPC routes have process-local rate limits.
- Private environment values are excluded from the public runtime configuration.

## Current limitations

There is no server upload or conversion endpoint yet, so server-side file validation, MIME/magic-byte validation, path traversal protection, archive bomb protection, conversion timeouts, temporary-file cleanup, and authenticated artifact downloads are not implemented. The client-side 100 MB limit is a UX guard, not a security boundary.

The one-year session lifetime and `SameSite=None` cookie policy should be confirmed against the deployment's embedding requirements. `SameSite=None` requires HTTPS and broadens cross-site cookie exposure compared with `Lax`.

## Dependency status

The production dependency tree now reports **0 vulnerabilities across 400 dependencies** with `pnpm audit --prod`. The lockfile was regenerated after updating direct dependencies and applying narrowly scoped pnpm workspace overrides for patched Express transitive packages. Typecheck, tests, and the production build pass against the resulting lockfile.

## Required worker controls

Before enabling server conversion:

- Accept multipart uploads only on an authenticated, rate-limited endpoint.
- Enforce server-side byte limits and reject mismatched extensions, MIME types, and file signatures.
- Generate random storage names; never use user filenames as paths.
- Keep each job in an isolated temporary directory.
- Reject encrypted, nested, oversized, and suspicious archives.
- Apply CPU, memory, wall-clock, and output-size limits to every worker.
- Delete input and intermediate files in a `finally` cleanup path.
- Authorize every status and download request against the owning user/job.
- Return safe, generic errors to clients and keep diagnostic details in server logs.
