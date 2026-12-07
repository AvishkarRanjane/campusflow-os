# Contributing to CampusFlow OS

Thank you for helping improve CampusFlow OS.

## Local Setup

1. Ensure **Node.js 24.x** or higher is installed (`node -v`).
2. Install dependencies:
   ```bash
   npm ci
   ```
3. Copy `.env.example` to `.env` and populate strong random values for `BETTER_AUTH_SECRET` and `CAMPUSFLOW_LICENSE_SECRET`. Never commit `.env` or `.env.local`.
4. Seed the local SQLite database:
   ```bash
   npm run db:seed
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

## Verification Checklist Before Opening a PR

Run all checks locally and verify zero failures:

```bash
npm run typecheck
npx eslint . --max-warnings 0
npm test
npm run build
```

For UI or workflow changes, run the Playwright end-to-end suite as well:

```bash
npm run test:e2e
```
