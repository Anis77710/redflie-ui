# Redflie UI

Redflie is a Next.js social publishing preview platform: a marketing site, business and creator workspaces (Studio, scheduling, calendar, media library, analytics, billing), a shopper feed, and an admin panel. It runs entirely in the browser with realistic demo data, so no database, backend, or social network credentials are needed.

## Requirements

- Node.js 20 or newer (tested on Node 22) and npm

## 1. Clone the repository

```bash
git clone https://github.com/Anis77710/redflie-ui.git
cd redflie-ui
```

## 2. Install dependencies

```bash
npm install
```

## 3. Start the app

```bash
npm run dev
```

Open http://localhost:3000.

If port 3000 is already in use, pick another port:

```bash
npm run dev -- -p 3004
```

There is no `.env` file and no setup step. The app works on first launch.

## Production build (optional)

```bash
npm run build
npm start
```

Add `-p 3000` to `npm start` to choose a port.

## Other scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler check |

## Environment variables

All optional:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_ENVIRONMENT` | Set to `Production` to show the Production label in the UI; otherwise it shows Staging |

## Where data is stored

Everything runs client side:

- The active workspace and its demo data are saved in your browser's `localStorage` under `redflie:session`, so your edits survive a page refresh.
- Accounts created with the register form are stored under `redflie:accounts` in the same browser (passwords are hashed with PBKDF2 when Web Crypto is available). This is a local preview only, not real authentication.
- Switching workspaces, signing out, or clearing the site data in your browser resets the workspace to fresh demo data.

## Routes to try

- `/` public landing page (signed out) or dashboard (signed in)
- `/?site=1` public site while signed in
- `/design-system` interactive style guide
- `/login`, `/register`, `/onboarding` access and setup flows
- `/app`, `/app/studio`, `/app/posts`, `/app/calendar`, `/app/accounts`, `/app/media`, `/app/analytics`, `/app/automation`, `/app/billing`, `/app/settings` business and creator workspace
- `/feed`, `/saved`, `/following`, `/preferences` shopper views
- `/admin` admin panel

## Troubleshooting

- **Port 3000 is in use**: start with `npm run dev -- -p 3004` (or any free port).
- **The preview shows old data**: clear the site data for `localhost` in your browser developer tools (Application, Local Storage), then reload.
- **Page does not load after pulling changes**: delete `node_modules` and the `.next` folder, run `npm install`, then `npm run dev`.

## Notes

- No real social provider tokens are needed. Manual token fields entered in previews are discarded.
- Live Meta OAuth, external publishing, automated posting, email delivery, payments, and file uploads are not connected.
- The app makes no API requests and requires no database.
