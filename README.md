# GitFinity

Local development checkpoint for an interactive developer portfolio. The first screen previews a stationary avatar. The Level 1 label is static. Only appearance choices are stored, in the current browser.

## Run locally

Use Node.js 24 with Corepack. From the repository root run:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open the loopback URL printed by Vite. The avatar preview runs without a database or credentials.

## Development API and Neon

The API runs separately on loopback. In another terminal, run `corepack pnpm dev:api`. The default URL is `http://127.0.0.1:3001`. The avatar preview still uses browser storage.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/v1/health` | Liveness without a database query |
| `GET /api/v1/ready` | Checks access to both tables without retrieving rows. Returns 503 on failure and reuses results for five seconds. |

The Neon CLI checkout is independent of Git. The current schema-only `development` branch expires on 2027-01-05 at 20:05 UTC. The branch and compute IDs are pinned in `apps/api/src/target.ts`. Never substitute production credentials. Replacing the branch requires reviewing and updating both pins.

1. The Neon CLI maintains ignored files `.neon` and `.env.local` in the repository root. Prisma Migrate reads only the direct development URL and branch ID. Verify the target with `corepack pnpm --filter @gitfinity/api db:status`. Apply reviewed migrations with `corepack pnpm --filter @gitfinity/api db:deploy`.
2. On a fresh development branch, provision a dedicated `gitfinity_api` role using Neon read-only access scoped to the `gitfinity` schema after migrating. Use the explicit branch ID. The users and profiles tables have row-level security enabled with no application policies yet.
3. Store that role's pooled URL and branch ID in `apps/api/.env.local` using the names in `apps/api/.env.example`. This file is ignored. The server validates the endpoint, role, TLS, port and exact local frontend origin. Keep both environment files private.
4. Run `corepack pnpm db:check` to verify connectivity, active row security and read-only privileges. This live check is separate from the offline test suite.

Rate limiting is in memory, 60 requests per minute per client IP. Review proxy trust, shared rate limits and TLS at deployment. Authentication, authorization policies and write endpoints are pending.

## Verify

Use installed Edge on Windows. On Linux and macOS install the test browser once with `corepack pnpm --filter @gitfinity/web exec playwright install chromium`.

```sh
corepack pnpm check
corepack pnpm audit
```

The check runs Vitest, TypeScript, a production build and Playwright tests using the built files on loopback port 4173. Browser tests cover keyboard and emulated touch input, storage errors, reset and reload. Screenshots are generated in `apps/web/test-results/`.

## Scope and security

- Avatars and the landscape are original, local graphics. There are no remote avatar requests.
- Browser preferences are untrusted. Only valid palette and style indices are restored. Future inventory, XP and ownership checks belong on the server.
- The web build disables automatic environment file loading and client environment prefixes. Never include credentials in client files. The preview security headers must also be configured on the eventual production host.
- The original PDF and PixelLab directory remain local and outside Git. Back them up separately. Only add reviewed runtime assets when needed.
- Start feature branches from `main` and review staged files before committing. Obtain explicit approval before pushing. The [GitHub repository](https://github.com/NayanPal01/GitFinity) is public. No deployment is configured.

See [the plan](GitFinity-Plan.md) for the room, identity, permissions and release criteria.
