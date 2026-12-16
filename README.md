# NARSync

NARSync is a centralized attendance monitoring system for the Related Learning
Experience (RLE) of nursing students at Bicol University Polangui. The repository
is organized as a frontend/backend project:

| Application | Location | Stack | Default URL |
| --- | --- | --- | --- |
| Student app (mobile) | `frontend/mobile` | React Native 0.88 + Expo SDK 58 | Expo dev server (Android APK) |
| Monitoring dashboard | `frontend/web` | React 19 + Vite | `http://localhost:5174/admin` |
| REST API | `backend` | Node.js + Express | `http://localhost:5000/api` |

The student application is a native React Native app built with Expo and shipped as
an Android APK. It preserves the screens, design, and workflows of the original
mobile-first web app using native components (no WebView). The monitoring dashboard
remains a React + Vite web app.

## Features

### Student app

- Student-only sign-in with sample credentials and Google sign-in flow
- Assigned RLE groups, duty details, and group rosters
- One-time facial registration with native camera capture and on-device face check
- Time in and time out with group photo capture, native GPS, and geofence checks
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

- React 19 + Expo (React Native 0.88) for the mobile app
- React 19 + Vite for the web dashboard
- JavaScript (JSX)
- React Navigation (mobile) and React Router (web)
- Lucide icons
- Expo Camera, Expo Location, ML Kit face detection (mobile)
- Plus Jakarta Sans font (bundled with Expo on mobile)
- Node.js + Express for the API
- npm workspaces for the monorepo
- PostgreSQL planned under `database/` (not implemented yet)

No UI framework or external state-management library is used.

## Repository structure

```text
NARSync/
  frontend/
    mobile/                 React Native + Expo student application
      android/              Generated native Android project (after prebuild)
      app.json              Expo app configuration and permissions
      index.js              Expo entry point
      src/
        assets/             Brand SVG components and mark
        components/         Student components
          ui/               Button, Card, Sheet, TextField, etc.
        contexts/           Session, attendance, theme, and toast state
        pages/              Student screens
        services/           Local sample data service
        theme/              Design tokens (light/dark)
        utils/              Dates, attendance rules, GPS, face check, exports
        App.jsx             Native stack navigation, auth guard, bottom nav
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
- For the mobile app: Android Studio with the Android SDK and a JDK 17+ (JDK 21
  recommended) to build the native Android project; or Expo Go on a device for
  JS-only development (ML Kit face detection requires a development/release build)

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
npm run dev:mobile    # Student app: start the Expo dev server
npm run dev:web       # Dashboard on http://localhost:5174/admin
npm run dev:backend   # API on http://localhost:5000
```

For the student app, open the project with Expo Go or run `npm run android:mobile`
to build and launch the native Android app on an emulator or connected device.
The dashboard is available at `/admin`. The web app proxies `/api` requests to
`http://localhost:5000`.

The dashboard's **Open student app** link uses `VITE_STUDENT_APP_URL` (default
`http://localhost:5173`). Copy `frontend/web/.env.example` to `frontend/web/.env`
if the student app is served from another origin.

### Build, preview, and lint

```bash
npm run build              # Export the mobile bundle and build the web dashboard
npm run build:mobile       # Export the Android JS bundle (expo export)
npm run build:web          # Build the dashboard
npm run android:mobile     # Build and run the native Android app
npm run lint
```

To produce a release APK locally:

```bash
cd frontend/mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

The APK is written to `frontend/mobile/android/app/build/outputs/apk/release/`.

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

Students sign in through the student app. Authorized personnel sign in separately
through `/admin/login`. The mobile app does not expose personnel login or role
selection.

## Student workflow

1. Sign in with the student account.
2. Open **Facial registration**, allow camera access, center your face in the guide,
   and capture the frontal photo. Registration is completed once and locked afterward.
3. From the **Dashboard**, choose **Time In**. The action opens at the published
   time-in window and captures a photo with the front camera for verification.
4. Allow location access so the GPS reading can be checked against the assigned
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

### Student app

| Screen | Route |
| --- | --- |
| Student login | `Login` |
| Dashboard | `Dashboard` |
| Duty assignment | `DutyDetails` |
| Facial registration | `FaceRegistration` |
| Attendance hub | `AttendanceHub` |
| Time in/out camera | `Capture` |
| Time in/out review | `Review` |
| Submission success | `Success` |
| Attendance history | `History` |
| Attendance record details | `RecordDetails` |
| Profile | `Profile` |
| Settings | `Settings` |

Screens are native React Navigation stack routes rather than browser URLs.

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
  attendance state and facial registration are persisted on-device with
  AsyncStorage, while theme preferences use the same storage.
- CSV exports on mobile share a generated file; PDF exports open the native print
  dialog. Face checks run on-device with ML Kit after capture.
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
- Face checks run on the captured photo using on-device ML Kit detection (live
  guidance is an approximate circle overlay). Photos are taken only when the user
  taps the capture button. If ML Kit is unavailable (for example in Expo Go), the
  captured-photo check is skipped with a visible notice.

## Theming

The system includes light and dark themes with persisted preferences. Theme switches
are available in the student **Settings** page and the dashboard **top bar** and
**Settings** page. Both login pages follow the saved or system theme and omit the
toggle so authentication stays focused and consistent.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev:mobile` | Start the Expo dev server for the student app |
| `npm run android:mobile` | Build and run the student app on Android |
| `npm run dev:web` | Start the dashboard on port 5174 |
| `npm run dev:backend` | Start the API with Node watch mode |
| `npm run build` | Export the mobile bundle and build the dashboard |
| `npm run build:mobile` | Export the student app Android bundle |
| `npm run build:web` | Build the dashboard |
| `npm run start:backend` | Start the API without watch mode |
| `npm run lint` | Run the linter across workspaces |

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — structure, responsibilities, and data flow
- [`docs/development.md`](docs/development.md) — setup, scripts, and troubleshooting
- [`docs/api.md`](docs/api.md) — current API endpoints and error format
- [`docs/restructuring-notes.md`](docs/restructuring-notes.md) — what moved and what stayed the same
