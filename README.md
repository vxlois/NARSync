# NARSync

NARSync is a centralized attendance monitoring system for the Related Learning
Experience (RLE) of nursing students at Bicol University Polangui. The repository
contains two role-specific interfaces served by one React application:

- **Student app** (`/`) — a mobile-first attendance experience for students.
- **Web dashboard** (`/admin`) — a desktop-first workspace for the RLE Coordinator
  and Department Head.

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

- React 19 + Vite
- JavaScript (JSX)
- React Router
- Lucide React icons
- MediaPipe Tasks Vision for face-guidance checks
- Plain CSS with a shared design system
- Local Plus Jakarta Sans variable font

No UI framework or external state-management library is used.

## Getting started

### Requirements

- Node.js 20 or newer
- npm

### Install and run

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`). The student
experience is mobile-first and is centered inside a phone-style frame on desktop.
The dashboard is available at `/admin`.

### Build, preview, and lint

```bash
npm run build
npm run preview
npm run lint
```

> On Windows, if `npm` is blocked by the PowerShell execution policy, use `npm.cmd`
> instead, for example `npm.cmd install` and `npm.cmd run dev`.

## Sample accounts

The current build uses a local data layer seeded with sample accounts and records.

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

### Student app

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

### Web dashboard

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

## Project structure

```text
src/
  admin/                  Authorized personnel dashboard
    components/           Sidebar, topbar, shell, shared admin UI
    pages/                Dashboard screens, including AdminLoginPage
    styles/               Admin design system (adm- prefix)
    utils/                CSV export helpers
    adminData.js          Personnel accounts, sample admin data, status helpers
    AdminProvider.jsx     Admin session, role access, and in-memory workspace state
    AdminApp.jsx          Admin route tree and auth guard
  components/             Reusable UI and app-specific components
    ui/                   Button, Card, Sheet, TextField, etc.
  context/                Student session, attendance, theme, and toast state
  data/                   Sample student, group, duty, and attendance data
  pages/                  Student screens
  styles/                 Design tokens, shared components, and page styles
  utils/                  Date/time formatting, attendance rules, GPS, and exports
  App.jsx                 Student routes and auth guard
  main.jsx                Providers and entry point
```

## Data and integration

- `src/data/sampleData.js` holds the student-facing sample dataset: account,
  assigned groups, duty sessions, facilities, and attendance history.
- `src/admin/adminData.js` holds the dashboard's personnel accounts, students,
  groups, schedules, locations, records, notifications, and settings.
- Student and admin state are managed by `AppProvider` and `AdminProvider`
  respectively. Both are isolated from the screens, so the shared API and database
  can replace the local data layer without rewriting the UI.
- Admin sessions are scoped to the browser tab through `sessionStorage`; student
  attendance state is held in React state for the current session.
- CSV exports and face-guidance processing run entirely in the browser.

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
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run the linter |
