# DonAid System – Developer Documentation

> _A modern, auditable donation tracking and reconciliation platform built with Next.js, Prisma, and a modular service architecture._

---

## Table of Contents

- [DonAid System – Developer Documentation](#donaid-system--developer-documentation)
  - [Table of Contents](#table-of-contents)
  - [System Overview](#system-overview)
  - [Architecture](#architecture)
    - [High-Level Component Diagram](#high-level-component-diagram)
  - [Data Model](#data-model)
    - [Example: Donation Model](#example-donation-model)
  - [Donation Lifecycle](#donation-lifecycle)
  - [Sequence Diagrams](#sequence-diagrams)
    - [1. Donation Flow](#1-donation-flow)
    - [2. Reconciliation Flow](#2-reconciliation-flow)
  - [Directory Structure](#directory-structure)
  - [API \& Service Layer](#api--service-layer)
  - [Authentication](#authentication)
  - [Environment Setup](#environment-setup)
  - [Testing](#testing)
  - [Deployment](#deployment)
  - [Best Practices](#best-practices)
  - [Contributing](#contributing)

---

## System Overview

DonAid is a robust, modular platform for tracking, auditing, and reconciling donations across multiple campaigns, merchants, and charities. It ensures transparency and accountability from donation to settlement, supporting complex flows like over-the-counter, campaign-based, and point-based donations.

---

## Architecture

- **Frontend:** Next.js (App Router, React 19, Tailwind CSS)
- **Backend:** Next.js API routes, modular service layer
- **Database:** MySQL (via Prisma ORM)
- **Authentication:** better-auth (email/password, phone/OTP, Prisma adapter)
- **Testing:** Jest-style async tests in `/tests`
- **CI/CD:** Vercel (recommended)

### High-Level Component Diagram

```mermaid
 graph TD
  UI[Next.js UI]
  API[API Routes / Services]
  DB[(MySQL/Prisma)]
  Auth[better-auth]
  UI -->|fetch/submit| API
  API -->|ORM| DB
  UI -->|Session| Auth
  API -->|Session| Auth
```

---

## Data Model

Entities are defined in Prisma models (see `/prisma/models`).

- **Charity, Campaign, Merchant, Partnership, Site, Point**: Core actors and relationships
- **Donation**: Tracks each donation, its status, and reconciliation
- **Acknowledgement, Remittance, Settlement**: Stages in the donation lifecycle
- **BankAccount, BankRecord**: For financial reconciliation

### Example: Donation Model

```prisma
model Donation {
  id  Int @id @default(autoincrement())
  tag String @unique
  partnershipId Int
  pointId Int
  acknowledgementTag String
  dueRelease DateTime
  settlementScheduleTag String?
  currency Currency @default(MYR)
  amount Int @default(0)
  timestamp DateTime @default(now())
  status DonationStatus @default(ACKNOWLEDGED)
  tracking Tracking[]
}
```

---

## Donation Lifecycle

1. **Donation**: User donates via merchant/campaign/point
2. **Acknowledgement**: Donation is acknowledged (receipt issued)
3. **Remittance**: Merchant remits funds to trustee
4. **Settlement**: Trustee settles funds to charity
5. **Tracking**: Donor can track donation status and flow

---

## Sequence Diagrams

### 1. Donation Flow

```mermaid
sequenceDiagram
  participant User
  participant UI as Next.js UI
  participant API as API/Service
  participant DB as Prisma DB
  User->>UI: Submit donation form
  UI->>API: POST /donation
  API->>DB: Create Donation
  API->>DB: Update Partnership/Point
  API-->>UI: Donation Tag/Receipt
  UI-->>User: Show receipt/QR
```

### 2. Reconciliation Flow

```mermaid
sequenceDiagram
  participant Merchant
  participant API
  participant DB
  participant Trustee
  Merchant->>API: Remit funds
  API->>DB: Create Remittance
  API->>DB: Link Donations
  Trustee->>API: Settle funds
  API->>DB: Create Settlement
  API->>DB: Update Charity
```

---

## Directory Structure

```plaintext
app/           # Next.js app router, pages, layouts
components/    # UI components (graphics, forms, tracking, etc)
libraries/     # Shared utilities, fonts, auth
prisma/        # Prisma schema, models, seed data
services/      # Modular business logic (donation, charity, remittance, etc)
tests/         # Async integration tests
public/        # Static assets
```

---

## API & Service Layer

- **Location:** `/services/`
- **Pattern:** Each domain (donation, charity, campaign, merchant, remittance, settlement, etc) has a service file with async functions for CRUD and business logic.
- **Example:** `services/donation.ts` provides `add`, `read`, etc.
- **API Routes:** Next.js API routes (e.g. `/api/auth`) wrap service logic for HTTP access.

---

## Authentication

- **Library:** `better-auth` (see `libraries/auth.ts`)
- **Features:** Email/password, phone/OTP, session management
- **Integration:** Used in both UI and API layers
- **API Route Example:** `/app/api/auth/[...all]/route.ts`

---

## Environment Setup

1. **Install dependencies:**

   ```zsh
   pnpm install
   # or npm/yarn
   ```

2. **Configure environment:**

   - Copy `.env.example` to `.env.local` and set DB/auth variables

3. **Setup database:**

   ```zsh
   pnpm prisma migrate deploy
   pnpm prisma db seed
   ```

4. **Run dev server:**

   ```zsh
   pnpm dev
   # Open http://localhost:3000
   ```

---

## Testing

- **Location:** `/tests/`
- **Pattern:** Async integration tests using Prisma and service layer
- **Run tests:**

  ```zsh
  pnpm test
  # or run individual test files with tsx
  ```

---

## Deployment

- **Recommended:** Vercel (see Next.js docs)
- **Build:**

  ```zsh
  pnpm build
  pnpm start
  ```

- **Production DB:** Use managed MySQL (PlanetScale, AWS RDS, etc)

---

## Best Practices

- Use service layer for all business logic (no DB calls in UI)
- Keep Prisma schema and models in sync
- Use environment variables for secrets
- Write integration tests for all flows
- Use TypeScript strict mode
- Follow Prettier and ESLint configs

---

## Contributing

- Fork and branch from `main`
- Write clear, tested code
- Document new features and flows
- Use mermaid diagrams for new flows
- Open PRs with context and screenshots if UI
