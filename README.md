# GitFinity

Local development checkpoint for an interactive developer portfolio. GitHub accounts, sessions and private usernames persist in the development database. The avatar remains browser-local and the Level 1 label is static.

## Run locally

Use Node.js 24 with Corepack. From the repository root run:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open `http://127.0.0.1:5173`. The avatar preview works independently. Sign-in requires the development API.

## GitHub sign-in

Use a development OAuth app with homepage `http://127.0.0.1:5173` and exact callback `http://127.0.0.1:3001/api/v1/auth/github/callback`. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` only in `apps/api/.env.local`. Restart the API after changing credentials. The Vite development server proxies `/api/v1` to the API. Use the numeric host consistently so the callback receives the browser cookie.

1. Choose **Sign in with GitHub**. The API binds a single-use state to the browser for ten minutes and exchanges the authorization code with PKCE. The server requests no additional scopes, reads the GitHub ID and login, and discards provider tokens.
2. Claim a username on first login. Usernames are lowercase and unique. The profile starts private. The stable GitHub ID identifies returning users even after a GitHub rename.
3. Reload the page to confirm the session. **Sign out** revokes the current database session and clears the cookie. Sessions expire after seven days. Only a digest of each opaque session token is stored in Postgres.

## Development API and Neon

The API runs separately on loopback. In another terminal, run `corepack pnpm dev:api`. The default URL is `http://127.0.0.1:3001`. The avatar preview still uses browser storage.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/v1/health` | Liveness without a database query |
| `GET /api/v1/ready` | Checks table access and the session lookup function without fetching user records. Returns 503 on failure and reuses results for five seconds. |

The Neon CLI checkout is independent of Git. The current schema-only `development` branch expires on 2027-01-05 at 20:05 UTC. The branch and compute IDs are pinned in `apps/api/src/target.ts`. Never substitute production credentials. Replacing the branch requires reviewing and updating both pins.

1. The Neon CLI maintains ignored files `.neon` and `.env.local` in the repository root. Prisma Migrate reads only the direct development URL and branch ID. Verify the target with `corepack pnpm --filter @gitfinity/api db:status`. Apply reviewed migrations with `corepack pnpm --filter @gitfinity/api db:deploy`.
2. On a fresh branch ensure the `gitfinity_api` role exists before applying the authentication migration. Use a dedicated non-owner login with schema usage and read-only table privileges scoped to `gitfinity`. All four tables have row-level security. The authentication migration grants execution on four fixed functions for account creation, session lookup, handle selection and revocation. The API has no direct table writes.
3. Store that role's pooled URL and branch ID in `apps/api/.env.local` using the names in `apps/api/.env.example`. This file is ignored. The server validates the endpoint, role, TLS, port and exact local frontend origin. Keep both environment files private.
4. Run `corepack pnpm db:check` to verify connectivity and grants. Run `corepack pnpm --filter @gitfinity/api db:check-auth` to test authentication functions in a development transaction that rolls back.

Only loopback HTTP development is configured. Cookies are HttpOnly and SameSite=Lax. Authentication writes require the exact frontend origin and a custom header. Rate limits and pending challenges live in one API process. For production, configure HTTPS, Secure cookies, a separate OAuth app, shared limits and challenges, and review proxy trust and access policies.

## Verify

Use installed Edge on Windows. On Linux and macOS install the test browser once with `corepack pnpm --filter @gitfinity/web exec playwright install chromium`.

```sh
corepack pnpm check
corepack pnpm audit
```

The check runs Vitest, TypeScript, a production build and Playwright tests on loopback port 4173. Browser tests simulate the authorization response and cover username selection, sign-out, keyboard and touch input, storage errors, reset and reload. Real GitHub consent requires a browser sign-in on port 5173. Screenshots are generated in `apps/web/test-results/`.

## Scope and security

- Avatars and the landscape are original, local graphics. There are no remote avatar requests.
- Browser preferences are untrusted. Only valid palette and style indices are restored. Future inventory, XP and ownership checks belong on the server.
- The web build disables automatic environment file loading and client environment prefixes. Never include credentials in client files. The preview security headers must also be configured on the eventual production host.
- The original PDF and PixelLab directory remain local and outside Git. Back them up separately. Only add reviewed runtime assets when needed.
- Start feature branches from `main` and review staged files before committing. Obtain explicit approval before pushing. The [GitHub repository](https://github.com/NayanPal01/GitFinity) is public. No deployment is configured.

See [the plan](GitFinity-Plan.md) for the room, identity, permissions and release criteria.
