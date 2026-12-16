# Development

## Requirements

- Node.js 20 or newer (Node 24 is used for local verification)
- npm

## Install

From the repository root:

```bash
npm install
```

The root uses npm workspaces, so one install covers `frontend/mobile`,
`frontend/web`, and `backend`.

> On Windows, if `npm` is blocked by the PowerShell execution policy, use
> `npm.cmd` instead, for example `npm.cmd install` and `npm.cmd run dev:mobile`.

## Run the applications

Run each process in its own terminal.

```bash
# Student app — http://localhost:5173
npm run dev:mobile

# Monitoring dashboard — http://localhost:5174/admin
npm run dev:web

# Express API — http://localhost:5000/api/health
npm run dev:backend
```

Both Vite apps proxy `/api` requests to `http://localhost:5000`, so future API
calls can use relative paths.

The dashboard's **Open student app** link reads `VITE_STUDENT_APP_URL` (default
`http://localhost:5173`). Copy `frontend/web/.env.example` to
`frontend/web/.env` when the student app runs on a different origin.

## Build and lint

```bash
npm run build          # Build both frontends
npm run build:mobile
npm run build:web
npm run preview:mobile # Preview the mobile build on port 4173
npm run preview:web    # Preview the dashboard build on port 4174
npm run lint           # Lint every workspace that defines a lint script
```

## Backend environment

Copy `backend/.env.example` to `backend/.env` when you need to override defaults:

```text
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

The backend deliberately has no database dependency yet. `database/migrations`
and `database/seeds` are placeholders for the future PostgreSQL implementation.

## Troubleshooting

- **Camera or location prompts do not appear**: use a browser and origin that
  allow `getUserMedia` and geolocation, and grant permission when prompted.
- **Dashboard shows the student login**: the dashboard is served under
  `/admin`; open `http://localhost:5174/admin`.
- **Port already in use**: stop the conflicting process or change the port in the
  relevant `vite.config.js`.
- **PowerShell blocks npm**: use `npm.cmd`.
