# Postdonate Play

Postdonate Play is the new implementation of the original prototype. It lets donors see what happens after a donation, from the merchant receipt through remittance, trustee settlement, reconciliation, and release to the charity.

This repository is independent from the [legacy live demo](https://github.com/donaidsystem/demo). Postdonate Play runs on Next.js on Vercel with Neon Postgres, and schedules its financial pipeline with Vercel Workflow.

## Explore the Product

Open the [live Postdonate Play deployment](https://demo.postdonate.com) and follow the [product walkthrough](docs/demo-guide.md). The walkthrough is written for product managers and new team members; it explains what to do and what each screen demonstrates.

For product context, use:

- [Product Status](docs/product-status.md) — users, shipped capabilities, limitations, and production boundaries.
- [Glossary](docs/glossary.md) — donation lifecycle, stakeholder, status, and report terminology.
- [Roadmap Guide](docs/roadmap.md) — how product managers, engineers, and agents maintain the GitHub Issues backlog.

## Develop Locally

### Requirements

- Node.js 22.13 or newer
- pnpm 11 (pinned in `package.json`; `corepack enable` selects it)
- Postgres, local or a Neon development branch
- Vercel access only for deployment

Install dependencies and prepare the local database:

```bash
pnpm install
cp .env.example .env
pnpm exec prisma validate
pnpm run db:generate
pnpm run db:migrate
pnpm dev
```

Open `http://localhost:3000`. See [Local Development](docs/local-development.md) to create the local Postgres role and database first. Only browser notifications need extra configuration.

See [Local Development](docs/local-development.md) for runtime choices, database inspection, reset instructions, commands, and troubleshooting. See [CONTRIBUTING.md](CONTRIBUTING.md) before making a change.

## Primary Checks

```bash
pnpm format:check
pnpm docs:check
pnpm exec prisma validate
pnpm typecheck
pnpm lint
pnpm check:unused
pnpm test
pnpm build
```

Browser tests use the database in `DATABASE_URL`:

```bash
pnpm run db:migrate
pnpm run test:e2e
```

See [Testing and CI](docs/testing.md) for suite ownership and when each check applies.

## Documentation

| Start here                                     | Audience                     | Contents                                                 |
| ---------------------------------------------- | ---------------------------- | -------------------------------------------------------- |
| [Product Walkthrough](docs/demo-guide.md)      | Product and new team members | Guided live or local donor journey                       |
| [Product Status](docs/product-status.md)       | Product and delivery teams   | Shipped behavior, boundaries, and limitations            |
| [Glossary](docs/glossary.md)                   | Everyone                     | Domain language and report codes                         |
| [Roadmap Guide](docs/roadmap.md)               | Product, engineers, agents   | GitHub Issues workflow, priorities, and milestones       |
| [Contributing](CONTRIBUTING.md)                | Engineers and agents         | First change, branches, validation, and pull requests    |
| [Architecture](docs/architecture.md)           | Engineers                    | Runtime shape, module ownership, and data model          |
| [Scheduling](docs/scheduling.md)               | Engineers                    | Scheduler chain, retries, job ordering, and event usage  |
| [Local Development](docs/local-development.md) | Engineers                    | Environment, Postgres, commands, troubleshooting         |
| [Testing and CI](docs/testing.md)              | Engineers                    | Pure, integration, browser, and CI coverage              |
| [Deployment](docs/deployment.md)               | Release operators            | Vercel and Neon setup, deploys, and release verification |

Code, configuration, Prisma models, and numbered SQL migrations remain authoritative. Documentation explains product intent, ownership, and operating procedures without copying values that tooling reports directly.

## Licence

The code is available under the [MIT Licence](LICENSE).

The photos and illustrations in `public/assets` belong to their owners and are not covered by it. Do not reuse them without permission or a licence of your own.
