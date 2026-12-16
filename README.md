# NARSync

NARSync is a centralized attendance monitoring system for the Related Learning
Experience (RLE) of nursing students at Bicol University Polangui. The repository
is organized as a frontend/backend project:

| Application | Location | Stack | Default URL |
| --- | --- | --- | --- |
| Student app (mobile-first) | `frontend/mobile` | React 19 + Vite | `http://localhost:5173` |
| Monitoring dashboard | `frontend/web` | React 19 + Vite | `http://localhost:5174/admin` |
| REST API | `backend` | Node.js + Express | `http://localhost:5000/api` |

The student application is a mobile-first React web app. It is intentionally kept
as-is during the restructuring so all existing screens, camera/geolocation
behaviour, and UI designs are preserved. A future React Native + Expo migration can
reuse the same pages, contexts, services, and utilities.

## Features

### Student app

- Student-only sign-in with sample credentials and Google sign-in flow
- Assigned RLE groups, duty details, and group rosters
- One-time facial registration with live camera guidance
- Time in and time out with group photo capture, live GPS, and geofence checks
- Evidence review, confirmation, and success states
- Searchable and filterable attendance history
- Profile, attendance preferences, and account settings

### Web dashboard

- Role-based access for the RLE Coordinator and Department Head
- Attendance overview, trends, and records that need follow-up
- Student and group management with membership reconciliation
- Duty schedule creation, validation, and publishing
- Clinical location management with GPS pins and check-in radii
- Attendance summaries, filters, evidence review, and CSV exports
- Reports, notifications, and workspace settings

## Tech stack

- React 19 + Vite for both frontends
- JavaScript (JSX)
- React Router
- Lucide React icons
- MediaPipe Tasks Vision for face-guidance checks
- Plain CSS with a shared design system
- Local Plus Jakarta Sans variable font
- Node.js + Express for the API
- npm workspaces for the monorepo
- PostgreSQL planned under `database/` (not implemented yet)

No UI framework or external state-management library is used.

## Repository structure

```text
NARSync/
  frontend/
    mobile/                 React + Vite student application
      public/               Static logos and favicons
      src/
        assets/             Future bundled assets
        components/         Student components
          ui/               Button, Card, Sheet, TextField, etc.
        contexts/           Session, attendance, theme, and toast state
        hooks/              Camera and face-check hooks
        layouts/            AppShell layout and bottom navigation frame
        pages/              Student screens
        services/           Local sample data service
        styles/             Design tokens, shared components, page styles
        utils/              Dates, attendance rules, GPS, exports, capture
        App.jsx             Student routes and auth guard
        main.jsx            Providers and entry point
    web/                    React + Vite monitoring dashboard
      public/               Static logos and favicons
      src/
        assets/             Future bundled assets
        components/         Dashboard components and shared admin UI
        contexts/           Admin session, theme, and toast state
        hooks/              Future dashboard hooks
        layouts/            Admin shell, sidebar, topbar
        pages/              Dashboard screens and personnel login
        services/           Sample dashboard data and role definitions
        styles/             Shared tokens, toast styles, admin stylesheet
        utils/              Formatting and CSV export helpers
        config/             Cross-application URLs
        App.jsx             Router and `/admin` mount
        AdminApp.jsx        Dashboard routes and auth guard
        main.jsx            Providers and entry point
  backend/
    src/
      config/               Environment configuration
      controllers/          Request handlers
      middleware/           Not-found and error handling
      routes/               API route registration
      services/             Future business/data-access services
      app.js                Express application
      server.js             HTTP server
  database/
    migrations/             PostgreSQL migrations (empty placeholder)
    seeds/                  PostgreSQL seeds (empty placeholder)
  docs/                     Architecture, development, API, and notes
  package.json              npm workspace scripts
```

## Getting started

### Requirements

- Node.js 20 or newer
- npm

### Install

From the repository root:

```bash
npm install
```

The root uses npm workspaces, so one install covers the mobile app, dashboard,
and backend.

### Run

Run each process in its own terminal:

```bash
npm run dev:mobile    # Student app on http://localhost:5173
npm run dev:web       # Dashboard on http://localhost:5174/admin
npm run dev:backend   # API on http://localhost:5000
```

The student experience is mobile-first and is centered inside a phone-style frame
on desktop. The dashboard is available at `/admin`. Both Vite apps proxy `/api`
requests to `http://localhost:5000`.

The dashboard's **Open student app** link uses `VITE_STUDENT_APP_URL` (default
`http://localhost:5173`). Copy `frontend/web/.env.example` to `frontend/web/.env`
if the student app is served from another origin.

### Build, preview, and lint

```bash
npm run build          # Build both frontends
npm run build:mobile
npm run build:web
npm run preview:mobile
npm run preview:web
npm run lint
```

> On Windows, if `npm` is blocked by the PowerShell execution policy, use `npm.cmd`
> instead, for example `npm.cmd install` and `npm.cmd run dev:mobile`.

## Sample accounts

The current build uses local data layers seeded with sample accounts and records.

### Student app

| Field | Value |
| --- | --- |
| Student ID | `2023-80007-12309` |
| Password | `narsync` |

### Web dashboard

| Role | Email | Password |
| --- | --- | --- |
| RLE Coordinator | `bryan.bejer@bup.edu.ph` | `narsync` |
| Department Head | `artemio.rivera@bup.edu.ph` | `narsync` |

Students sign in through `/login`. Authorized personnel sign in separately through
`/admin/login`. The mobile app does not expose personnel login or role selection.

## Student workflow

1. Sign in with the student account.
2. Open **Facial registration**, allow camera access, center your face in the guide,
   and capture the frontal photo. Registration is completed once and locked afterward.
3. From the **Dashboard**, choose **Time In**. The action opens at the published
   time-in window and uses the live front camera for verification.
4. Allow location access so the live GPS reading can be checked against the assigned
   facility's saved pin and check-in radius.
5. Review the attendance type, timestamp, GPS reading, geofence result, and duty
   location. Submit and confirm.
6. The success screen and attendance history update immediately.
7. **Time Out** unlocks at the scheduled shift end after a valid time in exists.
8. Use **History** to search records and inspect attendance details. Use
   **Profile → Settings** for preferences, data reset, and sign out.

If camera or location permissions are denied, the capture screens explain how to
allow them and provide a retry control.

## Web dashboard workflow

1. Open `/admin/login` and select the authorized personnel role.
2. Sign in with the matching account.
3. Use the sidebar to manage students, groups, schedules, locations, attendance
   records, reports, and settings.
4. Use the profile menu to switch roles or sign out.

The **RLE Coordinator** has full management access. The **Department Head** has
view-only oversight across every section, including CSV exports. Mutating controls
are disabled and accompanied by an access notice.

### Group registration sequence

The dashboard enforces the required order:

**Create Group → Assign Students → students open their assigned group → students
register their faces → progress updates**

A student can belong to only one group. Moving a student between groups updates both
groups' progress.

### Attendance summaries and filters

- The attendance page summarizes total records, on-time completions, late time-ins,
  students still on duty, and records missing a time out.
- Summary cards apply the matching status filter to the record table.
- Filters cover date range, RLE group, year level, clinical location, attendance
  status, and free-text search.
- Incomplete schedules remain drafts and cannot be published until every required
  field is complete.
- Reports and list exports generate CSV files in the browser.

## Routes

### Student app (`localhost:5173`)

| Screen | Route |
| --- | --- |
| Student login | `/login` |
| Dashboard | `/dashboard` |
| Duty assignment | `/duty` |
| Facial registration | `/face-registration` |
| Attendance hub | `/attendance` |
| Time in/out camera | `/attendance/:type/capture` |
| Time in/out review | `/attendance/:type/review` |
| Submission success | `/attendance/success/:recordId` |
| Attendance history | `/history` |
| Attendance record details | `/history/:recordId` |
| Profile | `/profile` |
| Settings | `/settings` |

### Web dashboard (`localhost:5174`)

| Screen | Route |
| --- | --- |
| Authorized personnel login | `/admin/login` |
| Overview dashboard | `/admin` |
| Students | `/admin/students` |
| Groups | `/admin/groups` |
| Create group | `/admin/groups/new` |
| Group details | `/admin/groups/:groupId` |
| Duty schedules | `/admin/schedules` |
| Clinical locations | `/admin/locations` |
| Attendance records | `/admin/attendance` |
| Reports | `/admin/reports` |
| Settings | `/admin/settings` |

## Backend API

The API is a scaffold for the future database-backed implementation. It currently
provides:

| Endpoint | Purpose |
| --- | --- |
| `GET /api` | API metadata |
| `GET /api/health` | Health and uptime check |

Configure the port and allowed origins by copying `backend/.env.example` to
`backend/.env`. See [`docs/api.md`](docs/api.md) for response examples.

## Data and integration

- `frontend/mobile/src/services/sampleData.js` holds the student-facing sample
  dataset: account, assigned groups, duty sessions, facilities, and attendance
  history.
- `frontend/web/src/services/adminData.js` holds the dashboard's personnel
  accounts, students, groups, schedules, locations, records, notifications, and
  settings.
- Student and admin state are managed by `AppProvider` and `AdminProvider`
  respectively. Both are isolated from the screens, so the shared API and database
  can replace the local data layer without rewriting the UI.
- Admin sessions are scoped to the browser tab through `sessionStorage`; student
  attendance state is held in React state for the current session.
- CSV exports and face-guidance processing run entirely in the browser.
- The PostgreSQL database, migrations, and seeds are not implemented yet.
  `database/migrations` and `database/seeds` are empty placeholders.

## Behaviour and data rules

- Students cannot create or change their assigned group or duty location.
- Facial registration is available only to students with an assigned RLE group. It
  is completed once during initial registration and locked afterward.
- Time In opens 15 minutes before the published duty start in Philippine Standard
  Time (UTC+8) and remains locked before that window.
- Time Out requires a valid Time In and unlocks when the published duty ends.
- Attendance status is derived from the recorded time in and time out. A time in
  after 7:15 AM is marked late.
- Geofence checks use a fresh, high-accuracy GPS reading compared against the
  assigned facility's saved pin and radius with the haversine formula.
- Facial registration and attendance capture use the live front camera. Photos are
  taken only when the user taps the capture button.

## Theming

The system includes light and dark themes with persisted preferences. Theme switches
are available in the student **Settings** page and the dashboard **top bar** and
**Settings** page. Both login pages follow the saved or system theme and omit the
toggle so authentication stays focused and consistent.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev:mobile` | Start the student app on port 5173 |
| `npm run dev:web` | Start the dashboard on port 5174 |
| `npm run dev:backend` | Start the API with Node watch mode |
| `npm run build` | Build both frontends |
| `npm run build:mobile` | Build the student app |
| `npm run build:web` | Build the dashboard |
| `npm run preview:mobile` | Preview the student production build |
| `npm run preview:web` | Preview the dashboard production build |
| `npm run start:backend` | Start the API without watch mode |
| `npm run lint` | Run the linter across workspaces |

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — structure, responsibilities, and data flow
- [`docs/development.md`](docs/development.md) — setup, scripts, and troubleshooting
- [`docs/api.md`](docs/api.md) — current API endpoints and error format
- [`docs/restructuring-notes.md`](docs/restructuring-notes.md) — what moved and what stayed the same
