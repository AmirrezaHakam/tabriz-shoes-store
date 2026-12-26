# Contributing to Tabriz Shoes Storefront

Thank you for your interest in contributing to **tabriz-shoes-store**.

## Prerequisites

- Node.js 20+ and npm

## Setup

```bash
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

## Workflow

1. Fork the repository and create a branch from `main` (for example, `feat/your-feature` or `fix/your-bug`).
2. Follow the RTL layout and design rules in `docs/DESIGN_RULES.md`.
3. Never commit `.env`, `prisma/dev.db`, or real credentials.
4. Run quality checks before opening a pull request:

```bash
npm run lint
npm run build
```

## Pull Requests

- Fill out the pull request template, including screenshots for UI or RTL layout changes.
- Keep diffs focused and use LF line endings.
