# DonAid Play

DonAid Play is the new implementation of the DonAid Verify prototype. It lets donors see what happens after a donation, from the merchant receipt through remittance, trustee settlement, reconciliation, and release to the charity.

This repository is independent from the [legacy live demo](https://github.com/donaidsystem/demo). DonAid Play runs on Next.js and Cloudflare Workers with D1, a Durable Object scheduler, and Cloudflare Workflows.

## Explore the Product

Open the [live DonAid Play deployment](https://donaid-demo.phyrasaur.workers.dev) and follow the [product walkthrough](docs/demo-guide.md). The walkthrough is written for product managers and new team members; it explains what to do and what each screen demonstrates.

For product context, use:

- [Product Status](docs/product-status.md) — users, shipped capabilities, limitations, and production boundaries.
- [Glossary](docs/glossary.md) — donation lifecycle, stakeholder, status, and report terminology.
- [Roadmap Guide](docs/roadmap.md) — how product managers, engineers, and agents maintain the GitHub Issues backlog.

## Develop Locally

### Requirements

- Node.js 22.13 or newer
- pnpm
- A Cloudflare account only for remote D1 operations and deployment

Install dependencies and prepare persistent local D1:

```bash
pnpm install
cp .env.example .env
pnpm exec prisma validate
pnpm run db:generate
pnpm run db:migrate:local
pnpm dev
```

Open `http://localhost:3000`. WhatsApp credentials are not required for donation, receipt, tracking, reporting, or ledger development; phone activation and notifications require configured credentials.

See [Local Development](docs/local-development.md) for runtime choices, database inspection, reset instructions, commands, and troubleshooting. See [CONTRIBUTING.md](CONTRIBUTING.md) before making a change.

## Primary Checks

```bash
pnpm docs:check
pnpm exec prisma validate
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Browser tests use persistent local D1:

```bash
pnpm run db:migrate:local
pnpm run test:e2e
```

See [Testing and CI](docs/testing.md) for suite ownership and when each check applies.

## Documentation

| Start here                                     | Audience                     | Contents                                                  |
| ---------------------------------------------- | ---------------------------- | --------------------------------------------------------- |
| [Product Walkthrough](docs/demo-guide.md)      | Product and new team members | Guided live or local donor journey                        |
| [Product Status](docs/product-status.md)       | Product and delivery teams   | Shipped behavior, boundaries, and limitations             |
| [Glossary](docs/glossary.md)                   | Everyone                     | Domain language and report codes                          |
| [Roadmap Guide](docs/roadmap.md)               | Product, engineers, agents   | GitHub Issues workflow, priorities, and milestones        |
| [Contributing](CONTRIBUTING.md)                | Engineers and agents         | First change, branches, validation, and pull requests     |
| [Architecture](docs/architecture.md)           | Engineers                    | Runtime shape, module ownership, and data model           |
| [Scheduling](docs/scheduling.md)               | Engineers                    | Durable Object, Workflow, D1, and job ordering            |
| [Local Development](docs/local-development.md) | Engineers                    | Environment, D1, runtime modes, commands, troubleshooting |
| [Testing and CI](docs/testing.md)              | Engineers                    | Pure, Worker, browser, and CI coverage                    |
| [Deployment](docs/deployment.md)               | Release operators            | Cloudflare provisioning and release verification          |

Code, configuration, Prisma models, and numbered SQL migrations remain authoritative. Documentation explains product intent, ownership, and operating procedures without copying values that tooling reports directly.
