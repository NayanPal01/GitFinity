# GitFinity — Product and engineering plan

30 December 2026 · Implementation started · Based on the 20-page `gitfinity.pdf` and the artwork in `img/`

## 1. Proposed technology stack

| Layer | Technology |
| --- | --- |
| Web application | React, TypeScript, Vite |
| Styling and accessible UI | Tailwind CSS, Radix UI, custom components, Lucide icons |
| Microinteractions | Motion |
| Room | React, CSS, layered PixelLab sprites and original pixel avatars |
| Client state and server data | Zustand and TanStack Query |
| Backend | Node.js, Express, TypeScript, REST API |
| Database | PostgreSQL and Prisma |
| Authentication | GitHub OAuth and server-side sessions |
| Input validation | Zod |
| Background work, later | BullMQ and Redis |
| Multiplayer, later | Socket.IO |
| Asset delivery | Cloudflare R2 and CDN |
| Testing | Vitest, Playwright, k6 |
| Infrastructure and delivery | Docker, GitHub Actions, pnpm workspaces |
| Monitoring | Sentry and structured logs |

Introduce each dependency when its feature needs it. The product name is **GitFinity**. The remaining technical and design choices are proposals awaiting review.

## 2. Product and audience

GitFinity replaces the temporary name DevVerse in the blueprint. Developers will turn their work into a shareable portfolio with a customizable avatar, an interactive pixel-art workspace and selected GitHub projects. The initial audience includes students, early-career developers, hackathon participants and open-source contributors.

A visitor should be able to open a project and follow its evidence links without signing in or walking through the room. The room and the accessible list view should show the same permitted content.

Later releases will support finding collaborators, joining guilds, working on shared projects and visiting multiplayer rooms. Verified contributions can unlock cosmetic rewards. XP should never determine professional standing or access to essential portfolio features.

## 3. How we'll build together

1. Discuss one feature, its purpose, layout and behavior.
2. Explain proposed file and dependency changes, backend and database work, security risks, costs, required credentials and acceptance tests.
3. Get approval before making changes.
4. Implement the complete base behavior for that feature.
5. Test on mobile and desktop, review security and share the results.
6. Gather feedback, agree on upgrades and polish the feature.
7. Review the finished feature together before moving to the next one.

Keep changes within the approved scope. Discuss paid services and major architecture changes in advance.

## 4. Visual and interaction design

Pair a clean developer interface with a playful pixel-art room. Start with deep charcoal backgrounds, graphite surfaces, electric violet accents and mint green success states. Use Geist Sans for general text, Geist Mono for technical information and a pixel font sparingly inside the game. Use moderate corner rounding, restrained lighting and purposeful motion. Consider a light theme later.

**Desktop** — Use collapsible navigation, a large room, contextual side panels, keyboard navigation, mouse interactions and drag-and-drop editing.

**Mobile** — Use bottom navigation where appropriate, generous touch targets, bottom sheets, full-screen room mode, touch placement and pinch-to-zoom where useful. Keep all actions available without hover.

| Interaction | Intended use |
| --- | --- |
| Toggle squash | Privacy and preferences |
| Tap pill glide | Switching tabs |
| Skeleton handoff | Loading profiles and projects |
| Button to progress | Saving, publishing and importing |
| Origin-aware menu | Avatar and furniture actions |
| Search expand | Developer and project discovery |
| Toast stack | Confirmations and notifications |
| Hold to confirm | Selected destructive actions when useful |
| Spring feedback | Inventory selection |
| Animated counters | XP and achievements |

Respect reduced-motion preferences. Support keyboard navigation, visible focus and accessible alternatives to gestures and timed holds.

### UI review sequence

Use these references for individual interactions. Keep the room and avatar as the visual focus. Reserve motion for feedback and real state changes.

1. **Welcome and GitHub sign-in.** Draw on React Bits and Aceternity UI for the backdrop and entrance. Use the GitFinity sprite for a short ExpoKit and Uiverse inspired loading state during the session check. Never delay sign-in for an animation.
2. **Navigation.** Adapt shadcn/ui patterns for a collapsible desktop sidebar and a compact mobile navigation bar. Show only the destinations available to the current visitor.
3. **Profile and controls.** Use Magic UI as a reference for subtle profile card highlights. Follow shadcn/ui and Uiverse for buttons and toggles, and shadcn/ui for dialogs and settings.
4. **Progression.** Animate confirmed XP changes using Motion Primitives as a reference. Reserve Motion-style celebrations for newly earned achievements. Keep Level 1 and 0 XP until the server awards progress.

The current stationary room uses React, SVG and CSS. Revisit Phaser if a future room feature requires a game engine.

## 5. PixelLab asset review

The original folder contains 20 PNG files. Preserve the originals.

| Category | Count |
| --- | ---: |
| Avatar, directional poses and walk sheet | 3 |
| Desks | 2 |
| Monitors | 3 |
| Laptop | 1 |
| Keyboard and mouse | 2 |
| Floor textures | 4 |
| Walls and corners | 2 |
| Doors | 2 |
| Window | 1 |

The avatar uses 64 × 64 frames. Both sprite sheets are 192 × 192. Floors are 32 × 32. Most furniture uses a 64 × 128 canvas with varying transparent padding. The triple-monitor sprite already includes a workstation.

The furniture is angled and the floor tiles are square. Use a responsive 2.5D diorama with anchored sprites and depth ordering. Test floor alignment and furniture scale before requesting new assets. Keep the avatar stationary, including in future public and shared rooms.

Request additional PixelLab assets only as needed. Likely needs include matching walls and corners, a chair, bookshelf, trophy cabinet, plants, notice board, avatar variants and separate hair, clothing and accessory layers. Record usage rights, versions, compatible slots, frame timing and attribution in the asset catalogue.

## 6. System design

Start with one modular backend and one PostgreSQL database. Keep clear boundaries between identity, profiles, avatars, rooms, projects, integrations and progression.

```text
Mobile and desktop browsers
          |
       HTTPS
          |
  CDN and web firewall
          |
    React + CSS
          |
     /api/v1
          |
  Node.js + Express
    |       |       |
PostgreSQL  |    Asset storage and CDN
         GitHub API

Later additions
  Redis + BullMQ -> sync and reward workers
  Socket.IO gateway -> live room sessions
```

React owns navigation, authentication screens, settings, forms, inventory and portfolio panels. A layered CSS scene uses accessible buttons for object interactions. Defer Phaser and Tiled.

The server determines identity, permissions, visibility, inventory ownership, reward eligibility, purchase prices and administrative access. For example, saving a premium desk requires the server to verify ownership. Room objects reference approved actions and project IDs. They cannot supply executable scripts.

Use typed request schemas, consistent errors and versioned routes. Example endpoints include `GET /api/v1/me`, `PATCH /api/v1/me/profile`, `GET /api/v1/users/:handle` and `PUT /api/v1/rooms/:id/layout`. Check authorization on every protected operation.

For GitHub imports, request consent, use stable provider IDs, cache selected public repository metadata and show the last sync time. Provide manual refresh, disconnection and removal of imported data. Introduce scheduled synchronization later with pagination, conditional requests, backoff and retry limits.

### Proposed workspace

```text
GitFinity/
├── apps/
│   ├── web/
│   ├── api/
│   ├── worker/          (later)
│   └── realtime/        (later)
├── packages/
│   ├── ui/
│   ├── shared/
│   ├── database/
│   └── assets/
├── infra/
├── docs/
├── img/                 (original PixelLab files)
├── .github/
└── gitfinity.pdf
```

Create directories only when required for the approved feature.

## 7. Database design

| Table | Responsibility |
| --- | --- |
| `users` | Internal identity |
| `github_accounts` | Stable GitHub identity and account linkage |
| `sessions` | Session expiry and revocation |
| `profiles` | Unique handle, biography, skills and visibility |
| `avatars` | Equipped asset IDs and color variants |
| `rooms` | Owner, template, visibility and revision |
| `room_objects` | Asset placement, rotation and allowed interactions |
| `assets` | Approved catalogue and asset metadata |
| `inventory` | Unique user and owned item pairs |
| `projects` | Portfolio descriptions, links and visibility |
| `repositories` | Imported public repository metadata |

Use UUIDs, UTC timestamps, foreign keys, unique constraints, indexed lookup fields and version-controlled migrations. Use bounded JSONB for flexible avatar settings. Store images in asset storage.

A room save must check ownership, inventory, placement bounds, placement overlap and reachable controls. Submit the current revision with every edit. Save changes atomically and return a conflict when another device has already saved a newer revision.

Later tables cover follows, connections, blocks, applications, memberships, tasks, guilds, channels, messages, activity events, rewards, notifications, reports and moderation logs.

Use append-only XP and cosmetic currency ledgers. A verified event gets a stable source ID and a unique reward key so retries cannot duplicate grants. Record purchases and inventory grants in one transaction. Keep XP separate from spendable cosmetic currency.

## 8. Security and operating controls

These are planned controls. Implementation and verification are pending.

| Area | Required controls |
| --- | --- |
| API keys and environment | Keep secrets server-side, ignore local environment files, provide placeholders only, validate configuration at startup and redact logs. |
| Git | Scan staged changes, history and CI for exposed credentials. Revoke and rotate any exposed keys. |
| Authentication | Use GitHub OAuth with minimal scopes, state and PKCE where supported. Encrypt retained provider credentials. |
| Sessions | Use Secure, HttpOnly, SameSite cookies with expiry, rotation and revocation. Keep tokens out of local storage. |
| Permissions and IDOR | Deny by default. Derive the user from the session and verify ownership or role for every resource. Test access using separate accounts. |
| Admin routes | Require server-side administrative privileges, MFA and audit logs. |
| Input and XSS | Validate types, sizes and URL schemes. Escape text, sanitize permitted markup and configure a content security policy. |
| SQL injection and database access | Use parameterized queries, restricted database roles, private credentials and tested row-level policies where appropriate. |
| CSRF and CORS | Protect state changes with CSRF tokens and origin checks. Prefer same-origin requests and explicitly allow trusted cross-origin clients only when needed. |
| HTTPS | Enforce HTTPS and configure HSTS for production. |
| Rate limits | Apply account and IP limits, request size limits and tighter quotas for sensitive or costly operations. |
| Uploads | Keep disabled until size, signature, format, scanning, storage isolation and access checks are ready. |
| Debugging | Disable production debug mode, restrict API documentation and return safe errors without private details. |
| Dependencies | Lock versions, scan dependencies and review security updates. |
| Spending | Agree on a budget before paid infrastructure. Configure provider caps where available, application quotas and alerts. |
| Recovery | Separate development, staging and production. Automate backups and test restoration. |

Start profiles and rooms as private until explicitly published. Exclude private repositories initially. Test that changing visibility removes unauthorized access through both the API and cached pages.

### Initial workspace review

Initial review found the PDF and 20 PNGs. Local Git was initialized for Phase 0. Keep original artwork and PDF local pending publication review. Authentication, hosted controls and database policies remain pending.

### Engineering references

- [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP REST security guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
- [OWASP secrets management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [GitHub OAuth documentation](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)

## 9. Feature roadmap

| Phase | Feature | Completion criteria |
| ---: | --- | --- |
| 0 | Engineering foundation | Workspace, tooling, tests and security baseline |
| 1 | Developer room | Stationary avatar and directly selectable room objects |
| 2 | GitHub authentication | Secure login, logout and session management |
| 3 | Developer profile | Persistent profile and privacy controls |
| 4 | Avatar customization | Equip, save and reload appearance |
| 5 | Room customization | Inventory, placement and persistent layouts |
| 6 | Portfolio objects | Interactive projects, skills and achievements |
| 7 | GitHub integration | Consent-based public repository import |
| 8 | Public portfolio | Shareable URL and accessible list view |
| 9 | Production readiness | Security, accessibility, performance, recovery and deployment checks |
| 10 | Progression | Verified XP, levels and cosmetic unlocks |
| 11 | Social features | Discovery, connections, reporting and safety controls |
| 12 | Project Hub | Applications, teams, tasks and milestones |
| 13 | Guilds | Communities, roles and moderation |
| 14 | Multiplayer | Live rooms, presence, reconnection and chat |
| 15 | Ecosystem | Quests, cosmetic economy and future expansion |

### V1 release criteria

- A user can sign in, set up a profile and customize their avatar and room.
- They can select public GitHub projects, attach them to furniture and reload their saved work on another device.
- Publishing creates a URL such as `/u/username`. Visitors can access permitted projects and evidence links without an account.
- Touch, mouse and keyboard users can complete the journey. A list view works independently of the game.
- Unauthorized edits and private reads fail in integration tests. Conflicting saves preserve existing work.
- Production monitoring, backups, restoration, accessibility checks, security review and staging load tests are complete.
- Pilot users can publish and share rooms. Review feedback and friction before expanding scope.

## 10. What the project owner needs to provide

| Resource | When and why |
| --- | --- |
| GitHub account and repository preference | Phase 0 for version control. Local setup can begin without a remote. |
| PixelLab originals and usage rights | Existing artwork is available. Confirm rights before publication and provide additional assets as needed. |
| GitHub OAuth application | Phase 2 for sign-in. Configure callback URLs for each environment. |
| PostgreSQL database | Phase 2 for identity and persistence. Local development can use Docker. |
| Cloudflare account and R2 storage | When CDN, DNS, protection or hosted assets are required. |
| Hosting account and domain | Before public deployment. Confirm name and domain availability. |
| Sentry account | Before launch for production error monitoring. |
| Redis | When background synchronization or shared state requires it. |
| Monthly budget | Before enabling paid services. Agree on alerts, limits and fallback behavior. |

### Optional MCP integrations

| Integration | Purpose |
| --- | --- |
| GitHub | Repository, issues and pull requests |
| Playwright | Browser and responsive UI checks |
| Context7 | Library documentation |
| PixelLab | Additional artwork generation |
| PostgreSQL | Restricted development database inspection |
| Cloudflare | Deployment and infrastructure management |
| Sentry | Production error investigation |

GitHub and Playwright are the highest priorities. No MCP connection, private API key or paid service is required to begin Phase 0. Use narrowly scoped access. Enter private values directly into local environment files or the deployment secret manager. Never paste credentials into chat or commit them.

## 11. First visible feature — The developer room

### Complete base version

- GitFinity branding and a responsive application shell.
- Level 1 starts at 0 XP with a basic desk, laptop and avatar in a minimal room. A chair and plant are proposed cosmetic unlocks at Level 2 (100 XP). All portfolio features remain available at Level 1.
- Stationary avatar, keyboard navigation and touch controls.
- Depth sorting, correct anchors, appropriate touch targets and reachable interactions.
- A computer that opens an accessible project details panel, plus a direct way to open it without walking.
- Asset loading, error recovery and tests for mobile, desktop, keyboard and performance.

### Upgrades after review

Improve optional idle animation, interaction highlights, ambient movement, shadows, mobile controls and panel transitions. Honor reduced motion throughout.

Keep authentication, XP, multiplayer and unrelated screens outside this feature.

## 12. Decisions before implementation

| Decision | Status |
| --- | --- |
| Product name | GitFinity, confirmed by the owner |
| Technology stack | React, Vite and TypeScript foundation started |
| Room perspective | Proposed angled 2.5D using the existing artwork. Traditional top-down remains an option. |
| Visual direction | Proposed dark interface with violet and mint accents |
| First implementation step | Phase 0 started with a local avatar preview. Review before the interactive room |

Keep local checkpoints by feature. Push only after explicit approval and agreement on the destination branch.

## 13. Avatar direction

Offer multiple starter looks and independent skin, hair and clothing colors from Level 1. The first local preview uses four original hairstyles, six options per palette and browser-only preferences. It grants no inventory or XP. Account saving, avatar layers, accessories and ownership validation remain later work. Verify commercial use, modification rights and attribution before introducing any third-party art.
