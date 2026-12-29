# GitFinity

Local development checkpoint for an interactive developer portfolio. The first screen previews a stationary avatar. The Level 1 label is static. Only appearance choices are stored, in the current browser.

## Run locally

Use Node.js 24 with Corepack. From the repository root run:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open the loopback URL printed by Vite. The avatar preview runs without a database or credentials.

## Neon

Neon CLI linked this workspace to GitFinity's existing **production** database branch. The Git branch does not select a database branch. Check the Neon target before running migrations and use a separate development database branch for schema work.

The CLI generated `neon.ts` and stores local project state in `.neon` and credentials in `.env.local`. Both local files are ignored by Git. Keep `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) on the server. The avatar preview still saves only in the browser.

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
- Work on local branches and inspect staged files before committing. Obtain explicit approval before pushing. No remote or deployment is configured.

See [the plan](GitFinity-Plan.md) for the room, identity, permissions and release criteria.
