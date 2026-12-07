# CampusFlow OS Mobile App (`mobile/` + `/mobile`)

Live-synced mobile companion app for **Teachers, Students, Verified Parents, Office Desks, and Principals**.

## How Live Sync Works
1. Open the Desktop/Web **Admin Studio** (`/app/institution-admin/studio`).
2. Add or update school/college branding, academic mode (`SCHOOL` / `COLLEGE`), standards/courses, subjects, examinations, staff/teachers, teacher-to-class assignments, students, verified parent links, or fee structures.
3. All connected mobile clients (PWA `/mobile` or Capacitor Android/iOS) poll `/api/mobile/state` and reflect every change live.

## Option A — Instant Mobile PWA (No Store Build Needed)
Open `/mobile` on Android Chrome or iOS Safari and tap **Add to Home Screen / Install App** (`src/app/manifest.ts` + PNG icons in `public/`).

## Option B — Build Android APK / AAB with Capacitor
```bash
cd mobile
npm install
npx cap add android
npx cap sync
npx cap open android
```
Then build the APK/AAB inside Android Studio or run `./gradlew assembleRelease` in `mobile/android/`.
To bake a school's production URL directly into `capacitor.config.json`, set `"server": { "url": "https://your-campus-domain/mobile" }` or let the bundled `www/index.html` prompt once on first launch.
