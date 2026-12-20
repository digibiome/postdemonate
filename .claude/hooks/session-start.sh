#!/usr/bin/env bash
# Prepares a Claude Code cloud session: deps, Prisma client, Playwright browser.
# Does nothing on local machines.
set -uo pipefail
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0

corepack enable >/dev/null 2>&1 || true
pnpm install --frozen-lockfile || pnpm install || echo "[session-start] pnpm install failed" >&2
pnpm db:generate || echo "[session-start] prisma generate failed" >&2
pnpm exec playwright install --with-deps chromium \
  || pnpm exec playwright install chromium \
  || echo "[session-start] playwright install failed" >&2
exit 0
