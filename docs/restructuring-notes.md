# Restructuring notes

This restructuring reorganized the original single Vite application into the
requested frontend/backend layout without redesigning screens or rewriting
feature logic.

## What moved

| Before | After |
| --- | --- |
| `src/pages`, `src/components`, `src/context` | `frontend/mobile/src/pages`, `components`, `contexts` |
| `src/components/AppShell.jsx` | `frontend/mobile/src/layouts/AppShell.jsx` |
| `src/hooks`, `src/styles`, `src/utils` | `frontend/mobile/src/hooks`, `styles`, `utils` |
| `src/data/sampleData.js` | `frontend/mobile/src/services/sampleData.js` |
| `src/admin/components` | `frontend/web/src/components` |
| `src/admin/pages` | `frontend/web/src/pages` |
| `src/admin/components/AdminShell.jsx` | `frontend/web/src/layouts/AdminShell.jsx` |
| `src/admin/AdminContext.jsx`, `AdminProvider.jsx` | `frontend/web/src/contexts` |
| `src/admin/adminData.js` | `frontend/web/src/services/adminData.js` |
| `src/admin/utils/csv.js` | `frontend/web/src/utils/csv.js` |
| `src/admin/styles/admin.css` | `frontend/web/src/styles/admin.css` |
| shared theme/toast providers and formatting | copied into `frontend/web/src` so the apps build independently |

## Preserved behaviour

- Student screens, routes, UI markup, styles, camera/geolocation behaviour,
  attendance rules, sample data, and CSV/PDF exports are unchanged.
- Dashboard screens, routes, role-based access, sample data, filters, and CSV
  exports are unchanged.
- The dashboard still uses the `/admin` route prefix, now on its own dev server.
- The student app no longer serves the dashboard at `/admin`; the dashboard is a
  separate application.
- Theme keys (`narsync.theme.v1`, `narsync-admin-*`) and sample credentials are
  unchanged.

## Intentional additions

- Express API scaffold with health endpoint and error middleware.
- Empty `database/migrations` and `database/seeds` placeholders. No database was
  implemented.
- npm workspaces and scripts for running/building each application.
- Documentation moved/expanded under `docs/`.

## Deliberate non-goal

The student application was kept as a mobile-first React + Vite app. Converting it
to React Native + Expo would require reimplementing every screen and would change
the current UI and behaviour, so it was not done as part of this reorganization.
The folder structure keeps screens, hooks, contexts, services, and utilities
separated to make a future Expo migration incremental.
