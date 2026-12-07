<div align="center">

# CampusFlow OS — Institutional Operating System

**Full-Stack School & College ERP, Commercial Onboarding Platform, and No-Code Admin Studio**

[![Live Website](https://img.shields.io/badge/Live%20Website-campusflow--os--green.vercel.app-0F4C5C?style=for-the-badge&logo=vercel&logoColor=white)](https://campusflow-os-green.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-24.x-0F4C5C?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16.5%20App%20Router-141918?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-0F4C5C?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-B44D12?style=flat-square)](./LICENSE)

**[Visit Live Platform](https://campusflow-os-green.vercel.app)** · **[Download Desktop (.exe) &amp; Mobile (.apk)](https://campusflow-os-green.vercel.app/downloads)** · **[Interactive Live Sandbox](https://campusflow-os-green.vercel.app/demo)** · **[Plans & ROI Calculator](https://campusflow-os-green.vercel.app/pricing)** · **[Architecture Docs](./docs/ARCHITECTURE.md)**

</div>

---

## Preview

<table>
  <tr>
    <td width="72%">
      <img src="./docs/preview-desktop.png" alt="CampusFlow OS Desktop Showcase" />
    </td>
    <td width="28%">
      <img src="./docs/preview-mobile.png" alt="CampusFlow OS Mobile Responsive View" />
    </td>
  </tr>
</table>

---

## Overview

**CampusFlow OS** is a unified SaaS commerce, onboarding, and institutional ERP architecture engineered for K-12 schools, junior colleges, degree colleges, and technical institutes. Every campus runs on one permission-isolated backend combining:

- **Commercial Showcase & Sandbox (`/`)**: Feature modules, solution guides, live browser sandbox (`/demo`), administrative ROI estimator (`/pricing`), and tracked institutional inquiry workflow (`CF-REQ-YYYY-NNN`).
- **Customer Account Portal (`/account/*`)**: Isolated pre-deployment portal for tracking request approvals, reviewing itemized quotations, signing digital agreements, confirming payments, and downloading licensed bundles.
- **Seller Control Console (`/seller/*`)**: Platform operator workspace across 17 operational views—request triage, custom pricing plans, HMAC-SHA256 license signing, Cloud/Self-Hosted/Hybrid provisioning, CMS editing, and audit logs.
- **8-Portal Institutional ERP (`/app/*` & `/external/[slug]`)**:
  - **Student & Verified Parent** (separated interfaces with verified guardian child switching)
  - **Faculty & Class Teacher** (section-scoped attendance + draft assessment entry)
  - **Academic Leadership** (attendance correction approvals & result publication locks)
  - **Office & Administration** (8 isolated clerical desks: Admissions, Accounts, Exams, Registrar, Superintendent, Transport, Library, Inventory)
  - **Management & Trustee** (executive collection and academic KPI visibility)
  - **Super Admin & No-Code Studio** (5-minute Setup Wizard, School/College schema toggle, Students & Verified Parents, Staff/Teacher Assignments, custom fees/certs)
  - **HR & Employee Self-Service** (payroll configuration + campus staff leave/payslips)
  - **External Microsite & Visitor Desk** (`/external/[slug]`)
- **Live-Synced Mobile Companion (`/mobile` & `mobile/`) + Desktop App (`desktop/`)**:
  - Dedicated PWA/mobile companion (`/mobile`) and Capacitor Android/iOS project (`mobile/`) for Teachers, Students, Parents, Office Desks, and Principals that syncs every Admin Studio edit live via `/api/mobile/state`.
  - Electron desktop wrapper (`desktop/`) for School/College management and Seller operators, plus `CAMPUSFLOW_CLEAN_INSTALL=true` mode for clean blank campus provisioning.

---

## Project Structure

```text
├── desktop/                      # Electron desktop app wrapper + institution connector UI
├── docs/
│   ├── ARCHITECTURE.md           # System boundaries & database design notes
│   ├── preview-desktop.png       # Verified desktop viewport preview
│   └── preview-mobile.png        # Verified mobile (375px) viewport preview
├── mobile/                       # Capacitor Android/iOS companion wrapper -> /mobile
├── public/                       # Static assets & PWA app icons
├── src/
│   ├── app/
│   │   ├── (marketing)/          # Public website (16 route groups: Home, Demo, Pricing, Features...)
│   │   ├── account/              # Customer Account Portal (6 pre-deployment modules)
│   │   ├── seller/               # Seller Control Console (17 operator modules)
│   │   ├── app/                  # Institutional ERP (8 role-scoped portals + Setup Studio)
│   │   ├── external/[slug]/      # Public institution microsites & admission intake
│   │   └── api/                  # Auth, commercial, ERP, admin & external route handlers
│   ├── components/
│   │   ├── marketing/            # Editorial showcase, interactive demo & ROI client components
│   │   ├── account/              # Customer workflow panels
│   │   ├── seller/               # Operator tables & license/deployment controls
│   │   ├── erp/                  # Portal workbenches & no-code Admin Studio
│   │   ├── auth/                 # Portal login views
│   │   ├── shell/                # Authenticated workspace navigation chrome
│   │   └── ui/                   # Design primitives & accessible badges/buttons
│   ├── db/                       # Relational schemas (SQLite + PostgreSQL DDL) & seeders
│   ├── lib/                      # Auth, RBAC, School/College Mode, HMAC Licensing & Automation
│   └── tests/                    # Vitest unit/integration suites & Playwright responsive E2E
├── .env.example                  # Sanitized environment template (no real credentials)
├── .gitignore                    # Excludes .env*, .vercel, SQLite DBs & build artifacts
├── .vercelignore                 # Excludes local .env and data files from Vercel uploads
├── docker-compose.yml            # Self-hosted PostgreSQL 16 + Redis 7 production topology
├── Dockerfile                    # Container build definition
├── next.config.ts                # Next.js 16 configuration, tracing & security headers
├── vercel.json                   # Vercel framework & HTTP security header configuration
└── vitest.config.ts / playwright.config.ts
```

---

## Quick Start

### Prerequisites
- **Node.js 24.x** (uses built-in `node:sqlite`)
- **npm 10+**

### Local Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/AvishkarRanjane/campusflow-os.git
   cd campusflow-os
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables securely**
   ```bash
   cp .env.example .env
   ```
   Generate unique cryptographically random values for `BETTER_AUTH_SECRET` and `CAMPUSFLOW_LICENSE_SECRET` inside `.env`. Never commit `.env` or secret tokens to version control.

4. **Seed the local database & start dev server**
   ```bash
   npm run db:seed
   npm run dev
   ```
   Open `http://localhost:3000`. Use interactive role selectors inside `/demo`, or sign in via the sample selector shortcuts on `/app/login`, `/account/login`, and `/seller/login`.

---

## Verification & Quality Checks

```bash
npm run typecheck                 # TypeScript strict check
npx eslint . --max-warnings 0     # ESLint zero-warning check
npm test                          # Vitest unit & integration suite
npm run build                     # Production Next.js build
npm run test:e2e                  # Playwright multi-viewport browser E2E suite
```

## Self-Hosted Docker Topology

For self-hosted deployments with PostgreSQL and Redis:

```bash
docker compose up -d
```

See [src/db/schema.postgres.sql](./src/db/schema.postgres.sql) for the PostgreSQL production schema and [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines.

## License

Released under the [MIT License](./LICENSE).
