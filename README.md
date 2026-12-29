# SkinSense: Skin Diary and Marketplace Mobile + Web Application

SkinSense is a full-stack skin-care app. Users photograph their face with a guide, mark spots, follow a daily routine and watch trends per face zone. A marketplace lets customers buy products from verified shops, and specialists prescribe routines. The frontend is a Next.js web app and an Expo (React Native) Android app. The backend is the Next.js API routes with Supabase (PostgreSQL, Auth, Storage) and Cloudinary for images.

Live web app and API: https://skinsense-v2-topaz.vercel.app

Source code: https://github.com/Tranthingocha-teo/skinsense-v2

Project files (report, database, setup guide, demo video): https://drive.google.com/drive/folders/1uprwY5czlWxIdIwzzr9V4noT29kmranY

## Features

### Customer
- Capture a face photo with a guide, tap-mark spots, tick the morning and evening routine, view per-zone trends.
- Browse products, add them to the cart, check out with Cash on Delivery (COD) or VietQR.
- Track orders and chat with the selling shop.
- Sign in with Google (there is no email and password login), edit the profile and avatar.

### Shop (seller)
- Register a shop and wait for admin approval.
- Product management: add, update and delete products with uploaded photos.
- Order management: confirm, ship or cancel the orders placed at the shop.
- Inbox: read and answer customer messages; an AI assistant answers first.

### Specialist
- Review clinical cases and prescribe a skin-care routine to a patient.

### Admin
- Manage users and roles, approve shops and products, and view all orders.

## Technology Stack

### Frontend
- Next.js 16 and React (web)
- Expo SDK 58, expo-router and React Native (Android app)
- Tailwind CSS and shadcn-style components, lucide-react icons
- Recharts (trend charts), next-intl (languages), sonner (toasts)
- Expo Camera, Expo Image Picker, MediaPipe Tasks Vision (face landmarks)

### Backend
- Next.js API routes (Node.js runtime), deployed on Vercel
- Supabase: PostgreSQL, Auth and Storage (Drizzle migrations)
- Cloudinary (signed product photo upload)
- Anthropic SDK (AI shop assistant, key stays on the server)
- Bun workspaces and Turbo (monorepo), Vitest and Jest (tests)

## Testing Instructions

The Android app uses native modules (camera, Google sign-in), so Expo Go cannot run it. Use the APK instead.

1. Build the APK with EAS: `cd apps/mobile && npx eas-cli build --platform android --profile preview`.
2. Download the APK from the build page and install it on an Android phone (USB debugging on, then `adb install app.apk`).
3. Open the app and sign in. The app calls the live server by default.

### Download the APK (QR code)

Scan this code with the phone camera, or open the link, then press **Install** or **Download** on the build page.

![QR code to download the SkinSense APK](docs/qr-download-apk.png)

https://expo.dev/accounts/h05/projects/skinsense/builds/5cb94887-7a6d-40ec-b13b-42fdd7656cc2

On the phone, allow "install unknown apps" for the browser, then open the downloaded APK.

For the web app, open the live link above in any browser.

Note: the web server runs on a hosting free tier, so the first request after a pause can take up to 30 seconds. This is a hosting delay, not a bug.

## Backend Setup

### Environment Variables

Create `apps/web/.env.local` with these names (never commit the values):

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID
SUPABASE_SERVICE_ROLE_KEY
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
CLOUDINARY_FOLDER
ANTHROPIC_API_KEY
```

`ANTHROPIC_API_KEY` is optional; without it the AI shop assistant is off.

Create `apps/mobile/.env` with:

```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
EXPO_PUBLIC_API_URL
EXPO_PUBLIC_ALLOW_BROWSER_OAUTH
```

Note: if the backend runs on your computer, set `EXPO_PUBLIC_API_URL` to the computer's IPv4 address (for example `http://192.168.1.10:3000`), not `localhost`. Find the address with `ip addr`.

## Starting the Project

Install once from the repository root: `bun install`.

### Starting the Backend and Web
1. Run `bun run --filter web dev` (or `cd apps/web && bun dev`).
2. Open `http://localhost:3000`.

### Starting the Mobile App
1. Run `bun run mobile:dev`, or `cd apps/mobile && bun start`.
2. Open the app on the phone with the dev client.

Important: set the environment variables before starting the backend.

## API Documentation

The API is a set of Next.js routes under `/api`. The main ones:

| Route | Purpose |
| :--- | :--- |
| `/api/auth/me` | Current user and role |
| `/api/admin/products` | List, add, approve and hide products |
| `/api/orders` | Create an order (login required) |
| `/api/user/orders` | List orders and change order status (shop confirms) |
| `/api/chat` | Customer and shop messages |
| `/api/upload/cloudinary` | Signed product photo upload |
| `/api/routine` | Morning and evening routine |
| `/api/specialist/cases` | Clinical cases and prescriptions |

Run the tests with `bun run test`, the type check with `bun run typecheck` and the linter with `bun run lint`.

## User Manual

### Backend
1. Create a Supabase project and apply the migrations in the repository.
2. Copy the project URL, anon key and service role key into `apps/web/.env.local`.
3. Create a Cloudinary account and copy the cloud name, key and secret.
4. Seed sample data with `bun run seed` if you want demo content.

### Frontend
1. Sign up as a customer, or ask an admin to grant the shop or specialist role.
2. Customers: open the shop, add a product to the cart and place the order.
3. Shops: open "Hồ sơ cửa hàng", add products with photos, then confirm incoming orders in the Orders tab.
4. Admins: approve shops and products before they appear in the marketplace.

---

## Developer notes (original README)

Skin diary app: capture a face photo with a guide, tap-mark spots, tick tonight's routine, and watch per-zone trends. Web (Next.js) and Android (Expo). Backend is Supabase.

You need only git, [bun](https://bun.sh), and for the Android app Android Studio. No AI tooling, shell aliases or editor plugins are required.

- **Team Roadmap & GitHub Projects**: [ROADMAP.md](ROADMAP.md) | [Interactive GitHub Board](https://github.com/users/Tranthingocha-teo/projects/2)
- **Scrum Sprints & Risk Governance**: [Sprint 1 Plan & Retro](docs/sprints/SPRINT_1.md) | [Sprint 2 Plan & Retro](docs/sprints/SPRINT_2.md) | [Dynamic Risk Register](docs/governance/RISK_REGISTER.md) | [Change Requests](docs/governance/CHANGE_REQUESTS.md) | [Traceability Matrix](docs/governance/TRACEABILITY_MATRIX.md)

## Timeline & Authorship Summary (Git & PR History)

> Why Pull Requests start at `#32`: GitHub shares one numbering sequence across Issues and Pull Requests (`#1–#31` are Issues), and the **first 49 commits on `main`** (`2026-10-24` to `2026-11-03`) were committed directly to `main` by `@Tranthingocha-teo` before the team adopted the Pull Request workflow at `PR #32` (`2026-11-09`).

| Phase | Dates | Scope & Key Links | Primary Contributors |
| :--- | :--- | :--- | :--- |
| **1. Sprint 1 Foundation & `v1.0.0`** | `2026-10-24` | First **37 direct commits** ([`29b6de5`](https://github.com/Tranthingocha-teo/skinsense-v2/commit/29b6de5)..[`465f753`](https://github.com/Tranthingocha-teo/skinsense-v2/commit/465f753)), Issues [#1](https://github.com/Tranthingocha-teo/skinsense-v2/issues/1)–[#23](https://github.com/Tranthingocha-teo/skinsense-v2/issues/23) (`102 SP`), [`v1.0.0` Release](https://github.com/Tranthingocha-teo/skinsense-v2/releases/tag/v1.0.0) | `@Tranthingocha-teo` (100%) |
| **2. Early Sprint 2 Baseline (Pre-PR)** | `2026-10-25` – `2026-11-03` | Next **12 direct commits** ([`ae10973`](https://github.com/Tranthingocha-teo/skinsense-v2/commit/ae10973)..[`ac70fab`](https://github.com/Tranthingocha-teo/skinsense-v2/commit/ac70fab)) tracked in Issue [#75](https://github.com/Tranthingocha-teo/skinsense-v2/issues/75) (`8 SP`: real auth, 4-role workstations, 3-tier marketplace, routine UX) | `@Tranthingocha-teo` (100%) |
| **3. Sprint 2 Collaborative PR Phase** | `2026-11-09` – `2026-11-15` | [Pull Requests `#32+`](https://github.com/Tranthingocha-teo/skinsense-v2/pulls?q=is%3Apr) (Admin, Specialist, Shopee Mall, Media, Privacy, CI/CD & Risk Governance; Milestones `5`–`6`) | `@Tranthingocha-teo` (`36+` merged PRs from `#37+`) |
- Start here if you are taking this project over: [docs/HANDOFF.md](docs/HANDOFF.md)
- Day-to-day commands, repository layout, emulator, Maestro and backend facts: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)
- Architecture decisions: `docs/adr/`. Research and rationale: `docs/research/` (start with `2026-09-11-landscape-and-decisions.md`).
- Work history and tickets: `.scratch/` (plain markdown, see `docs/agents/issue-tracker.md` for the conventions).

## Quick start

```
bun install
bun run typecheck   # all workspaces
bun run test        # vitest (domain, web) and jest-expo (mobile)
bun run doctor      # verify environment & backend configuration
cd apps/web && bun dev   # http://localhost:3000
```

### Setup Guides from Zero
Running the apps against a live backend needs your own Supabase project and credentials:
- **Supabase Backend & Migrations**: [docs/setup-guides/supabase.md](docs/setup-guides/supabase.md)
- **Google OAuth Setup**: [docs/setup-guides/google-oauth.md](docs/setup-guides/google-oauth.md)
- **Deployment & Production Runbook**: [docs/setup-guides/deployment.md](docs/setup-guides/deployment.md)

CI (`.github/workflows/ci.yml`) runs `bun install --frozen-lockfile`, `bun run lint`, `bun run typecheck`, `bun run test`, and `bun run build` on every push and PR to `main` with no secrets. Mobile preflight and optional EAS preview builds run via `.github/workflows/mobile-preview.yml`.

## AI agents (optional)

`AGENTS.md` and `CLAUDE.md` are workflow notes for AI coding agents. Nothing in them is needed to build, test or run the project.
