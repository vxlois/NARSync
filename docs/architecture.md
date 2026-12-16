# Architecture

NARSync is split into a mobile-first student frontend, a desktop-first
monitoring dashboard, and an Express API.

```text
NARSync/
  frontend/
    mobile/     React Native + Expo student application
    web/        React + Vite RLE monitoring dashboard
  backend/      Node.js + Express REST API
  database/     PostgreSQL migrations and seeds (placeholders)
  docs/         Project documentation
```

## Frontend: mobile

The student experience is a native React Native application built with Expo SDK 58
and shipped as an Android APK. The original screens, design tokens, state, and
workflows are preserved with native components (no WebView). Navigation uses a
React Navigation native stack with a custom bottom navigation bar, camera and GPS
use Expo modules, exports use native sharing/printing, and facial checks use ML Kit
face detection on the captured photo.

```text
frontend/mobile/
  android/                Generated native Android project (after prebuild)
  app.json                Expo configuration, permissions, and plugins
  index.js                Expo entry point
  src/
    assets/               Brand logo SVG components
    components/           Student components and the shared ui/ primitives
    contexts/             Session, attendance, theme, and toast state
    pages/                Student screens
    services/             Local sample data service
    theme/                Design tokens and font families
    utils/                Attendance rules, formatting, GPS, exports, face check
    App.jsx               Native stack navigation, auth guard, bottom nav
```

## Frontend: web

The monitoring dashboard is the former `/admin` workspace, now a standalone
Vite application. It keeps the `/admin` route prefix so existing deep links and
documentation continue to work. Open `http://localhost:5174/admin`.

```text
frontend/web/
  public/                 Static brand assets
  src/
    assets/               Future bundled assets
    components/           Dashboard shell controls and shared admin UI
    contexts/             Admin session, theme, and toast state
    hooks/                Future dashboard hooks
    layouts/              AdminShell layout (sidebar, topbar, main area)
    pages/                Dashboard screens, including the personnel login
    services/             Sample dashboard data and role definitions
    styles/               Design tokens, shared components, and admin styles
    utils/                Formatting and CSV export helpers
    config/               Cross-application URLs
    AdminApp.jsx          Dashboard route tree and auth guard
    App.jsx               Browser router and `/admin` mount
    main.jsx              Provider composition and entry point
    index.css             Style entry point
```

## Backend

The backend is a small Express API. It currently exposes only health and API
metadata endpoints. No database connection, ORM, authentication, or business
routes are implemented yet.

```text
backend/
  src/
    config/               Environment configuration
    controllers/          Request handlers
    middleware/           Not-found and error handling
    routes/               API route registration
    services/             Future business and data-access services
    app.js                Express application
    server.js             HTTP server and graceful shutdown
```

## Data flow

- Student state is managed by `AppProvider` using the local
  `services/sampleData.js` dataset. Attendance state is held in React state for
  the current session.
- Dashboard state is managed by `AdminProvider` using `services/adminData.js`.
  Admin sessions are scoped to the browser tab through `sessionStorage`.
- Both providers isolate screens from the data source, so a shared API and
  PostgreSQL can replace the local data layer without rewriting the UI.
- CSV exports and face-guidance processing run entirely in the browser.

## Design system

The two apps share the same design language and Plus Jakarta Sans variable font.
The student app keeps the light/dark theme tokens in `frontend/mobile/src/styles`.
The dashboard keeps its own copies of the shared tokens and toast styles alongside
the `adm-` prefixed dashboard stylesheet, so each app can be built and deployed
independently.
