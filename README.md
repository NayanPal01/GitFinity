# GitFinity

Local development checkpoint for an interactive developer portfolio. GitHub accounts, sessions, profile details and saved avatars persist in the development database. Level 1 and 0 XP are static until progression is implemented.

## Run locally

Use Node.js 24 with Corepack. From the repository root run:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open `http://127.0.0.1:5173` in a signed-out browser for the interactive welcome screen. Try a hairstyle and hoodie in the room preview, then select **Continue in studio** to bring that look into `/studio`. Only **Save avatar** updates the guest avatar in this browser. Sign-in requires the development API.

## GitHub sign-in

Use a development OAuth app with homepage `http://127.0.0.1:5173` and exact callback `http://127.0.0.1:3001/api/v1/auth/github/callback`. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` only in `apps/api/.env.local`. Restart the API after changing credentials. The Vite development server proxies `/api/v1` to the API. Use the numeric host consistently so the callback receives the browser cookie.

1. Choose **Sign in with GitHub**. The API binds a single-use state to the browser for ten minutes and exchanges the authorization code with PKCE. The server requests no additional scopes, reads the GitHub ID and login, and discards provider tokens.
2. Claim a username on first login. Usernames are lowercase and unique. The profile starts private. The stable GitHub ID identifies returning users even after a GitHub rename.
3. Reload the page to confirm the session. **Sign out** revokes the current database session and clears the cookie. Sessions expire after seven days. Only a digest of each opaque session token is stored in Postgres.

## Profile and sharing

After claiming a username, open **Edit profile** to add a display name, profession, location, availability, bio, skills and HTTPS links. The optional GitHub link uses the connected account. The pixel character is the only profile portrait.

Use **Avatar studio** to customize a look and save it to your account. Guests save locally. When an account has no saved avatar, the studio can import a guest look from the same browser with explicit confirmation.

Choose a preset in **Quick looks**, then edit the hair, skin or hoodie. **Randomize** offers a four-second undo window, which ends when you change or save the look. The picker uses Radix and Motion with the same pixel artwork as the room. No Expo project or paid ExpoKit source is included.

The supplied [React Bits components](apps/web/src/bits/LICENSE.md) provide workspace navigation, the sign-in and saving indicators, the animated background, undo for randomizing and the project slot meter. The guest landing page uses SpecularButton for GitHub sign-in and FlexCarousel to preview local pixel avatars. Reduced motion and browsers without WebGL 2 get a static picker with the same choices. The original integration prompts and notes are kept locally in the Git-ignored `asset-sources/react-bits/` directory.

Choose **Preview** to inspect the saved visitor view, including the Room tab and featured projects. **Publish profile** enables `/u/<handle>` without requiring sign-in. Further saved changes appear publicly until you choose **Make private**. The local URL only works on the development computer. No internet deployment is configured.

## Starter room

Open **Room** after signing in and choosing a username. The twilight scene uses the saved avatar. Select the character to open Avatar studio, the lamp to toggle its light for this visit, or the laptop to open featured projects. Visitors can select the character to return to Profile.

Use **Projects** to add, edit, reorder or remove up to three manual entries. Each has a title, description and optional HTTPS repository and demo links. These projects are self-reported. Visitors can open the same showcase from the profile without using the scene. Removing an entry only changes GitFinity.

Choose **Edit room** to store or restore the brass lamp, string lights and code sign. **Save room** remembers these three choices for your handle in this browser. **Reset** previews the starter layout and **Cancel** discards the draft. The desk and laptop are fixed. The chair and plant illustrate planned Level 2 rewards. No XP or inventory is granted by the editor.

The editor is available only in the signed-in owner view. Visitor previews and public pages use the starter layout. Layout changes do not reach the API or sync between devices. Clearing browser storage resets them.

The room uses local runtime copies of five owner-supplied PixelLab sprites (desk, laptop, window, door and oak floor). The brass floor lamp, office chair and monstera are from [PtDesigns’ Electronics and Home Details v1.0](https://ptdesigns.itch.io/household-pixel-art-props), released under [CC0](apps/web/src/room/assets/PtDesigns-LICENSE.txt). The source archive stays outside Git in `asset-sources/`.

## Development API and Neon

The API runs separately on loopback. In another terminal, run `corepack pnpm dev:api`. The default URL is `http://127.0.0.1:3001`.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/v1/health` | Liveness without a database query |
| `GET /api/v1/me/profile` | Current owner's profile and revision |
| `PATCH /api/v1/me/profile` | Update details, avatar, ordered project list or visibility separately. The API validates the session, origin, custom header and revision. Stale saves return 409. |
| `GET /api/v1/users/:handle` | Published fields only. Private and missing profiles both return 404. |
| `GET /api/v1/ready` | Checks table access and the session lookup function without fetching user records. Returns 503 on failure and reuses results for five seconds. |

The Neon CLI checkout is independent of Git. The current schema-only `development` branch expires on 2027-01-05 at 20:05 UTC. The branch and compute IDs are pinned in `apps/api/src/target.ts`. Never substitute production credentials. Replacing the branch requires reviewing and updating both pins.

1. The Neon CLI maintains ignored files `.neon` and `.env.local` in the repository root. Prisma Migrate reads only the direct development URL and branch ID. Verify the target with `corepack pnpm --filter @gitfinity/api db:status`. Apply reviewed migrations with `corepack pnpm --filter @gitfinity/api db:deploy`.
2. On a fresh branch ensure the `gitfinity_api` role exists before applying the authentication migration. Use a dedicated non-owner login with schema usage and read-only table privileges scoped to `gitfinity`. All four tables have row-level security. The authentication migration grants execution on four fixed functions for account creation, session lookup, handle selection and revocation. The API has no direct table writes.
3. Store that role's pooled URL and branch ID in `apps/api/.env.local` using the names in `apps/api/.env.example`. This file is ignored. The server validates the endpoint, role, TLS, port and exact local frontend origin. Keep both environment files private.
4. Run `corepack pnpm db:check` to verify connectivity and grants. Run `corepack pnpm --filter @gitfinity/api db:check-auth` to test authentication, profile functions, projects, account isolation, publishing and revocation in a development transaction that rolls back.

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
