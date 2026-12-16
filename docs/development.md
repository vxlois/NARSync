# Development

## Requirements

- Node.js 20 or newer (Node 24 is used for local verification)
- npm
- Android Studio with the Android SDK and a JDK 17+ (JDK 21 recommended) for
  native Android builds of the mobile app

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
# Student app - Expo dev server
npm run dev:mobile

# Monitoring dashboard - http://localhost:5174/admin
npm run dev:web

# Express API - http://localhost:5000/api/health
npm run dev:backend
```

The web dashboard proxies `/api` requests to `http://localhost:5000`, so future
API calls can use relative paths.

The dashboard's **Open student app** link reads `VITE_STUDENT_APP_URL` (default
`http://localhost:5173`). Copy `frontend/web/.env.example` to
`frontend/web/.env` when the student app runs on a different origin.

## Build and lint

```bash
npm run build          # Export the mobile bundle and build the dashboard
npm run build:mobile   # Export the Android JS bundle (expo export)
npm run build:web
npm run android:mobile # Build and run the native Android app
npm run lint           # Lint every workspace that defines a lint script
```

To produce a local release APK:

```bash
cd frontend/mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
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

- **Camera or location prompts do not appear**: on mobile, allow camera and
  location permissions when prompted (or in device settings); on web, use a
  browser and origin that allow `getUserMedia` and geolocation.
- **ML Kit face check unavailable**: the live guidance is approximate in all
  builds; the captured-photo face check requires a development/release build
  (Expo Go does not include the ML Kit native module, so capture proceeds with a
  notice).
- **Dashboard shows the student login**: the dashboard is served under
  `/admin`; open `http://localhost:5174/admin`.
- **Port already in use**: stop the conflicting process or change the port in the
  relevant `vite.config.js`.
- **PowerShell blocks npm**: use `npm.cmd`.
