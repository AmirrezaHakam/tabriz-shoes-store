# Contributing

Thanks for your interest in improving Tabriz Shoes Store.

## Getting Started

1. Fork the repository and create a topic branch from the default branch.
2. Follow the local setup steps in [README.md](README.md#setup).
3. Keep changes focused and avoid unrelated refactors or formatting churn.

## Development Guidelines

- Preserve the Persian RTL conventions, design tokens, and accessibility behavior of existing components.
- Do not commit `.env` files, credentials, payment keys, or customer data.
- Do not edit generated or environment-specific files.
- Keep `package.json` and `package-lock.json` in sync if dependencies change.
- Add or update documentation when behavior or setup changes.

## Verification

Before opening a pull request, run:

```bash
npm run lint
npm run build
```

Include a short summary of what changed and how it was verified.

## Pull Requests

- Use the pull request template.
- Link related issues where applicable.
- Keep pull requests small enough to review comfortably.

By contributing, you agree that your contributions are licensed under the repository's [MIT License](LICENSE).
