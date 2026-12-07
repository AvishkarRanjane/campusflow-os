# CampusFlow OS — System Architecture

## Overview

CampusFlow OS separates public product evaluation, pre-deployment customer commercial tracking, platform operator administration, and multi-tenant institutional ERP operations under explicit authentication and permission boundaries.

## Four-Tier Architecture

1. **Public Commercial Showcase (`/`)**:
   - Editorial showcase site with 16 route groups, live sandbox demo (`/demo`), institutional ROI estimator (`/pricing`), and tracked inquiry intake (`POST /api/commercial/requests` issuing `CF-REQ-YYYY-NNN` IDs).
2. **Customer Account Portal (`/account/*`)**:
   - Strictly pre-deployment portal isolated from internal student/faculty ERP records (`src/lib/commercial/customer-queries.ts`). Handles inquiry status, quotation approvals, digital agreements, invoices, HMAC license visibility, and support tickets.
3. **Seller Control Console (`/seller/*`)**:
   - Manages institutional leads, demo bookings, custom quotations, subscriptions, HMAC-SHA256 license minting, Cloud/Self-Hosted/Hybrid deployment provisioning, releases, CMS blocks, and audit trails.
4. **Multi-Tenant Institutional ERP (`/app/*` & `/external/[slug]`)**:
   - **Portal 01 — Student & Verified Parent**: Separated dashboards with guardian verification enforcement (`verified = 1`).
   - **Portal 02 — Faculty & Teacher**: Section-scoped attendance marking (Manual / RFID / Face queue) and draft assessment entry.
   - **Portal 03 — Academic Leadership**: Attendance exception approvals and institutional result publication lock.
   - **Portal 04 — Office & Administration**: Eight isolated clerical workspaces (`Admission`, `Accounts`, `Exams`, `Registrar`, `Superintendent`, `Transport`, `Library`, `Inventory`).
   - **Portal 05 — Management & Trustee**: Financial collection & executive ratio views without clerical clutter.
   - **Portal 06 — Super Admin & No-Code Studio**: Five-minute Setup Wizard and live customization of School/College Mode schemas, grading scales, fee heads, certificate templates, and RBAC rules — with medical/government PII redacted unless a time-bounded `ScopedSupportGrant` is active.
   - **Portal 07 — HR & Employee Self-Service**: Payroll and leave administration alongside campus staff self-service.
   - **Portal 08 — External Public Portal**: Institution microsites (`/external/[slug]`), admission inquiries, and QR visitor gate passes.

## Persistence & Runtime Environment

- **Local & Serverless Runtime**: Node 24 built-in `node:sqlite` (`DatabaseSync`) defined in `src/db/schema.sql` with automatic runtime fallback to `/tmp/campusflow.db` on Vercel serverless deployments.
- **Self-Hosted / Container Production**: PostgreSQL 16 + Redis 7 Compose stack (`docker-compose.yml`) and matching PostgreSQL DDL (`src/db/schema.postgres.sql`).
