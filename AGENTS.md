<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Design System Workflow

- Read root [DESIGN.md](DESIGN.md) before making any visual UI or styling edits and follow its tokens, RTL rules, and banned patterns.
- Keep visual redesigns and token changes on a dedicated `style/*` branch, separate from backend/API/schema/logic changes.

## Tool Routing

- **Context7 (MCP):** Query before writing code against fast-moving libraries (Next.js, Compose Multiplatform, Tailwind, PyTorch).
- **Spec / Track Workflow (Conductor adaptation):** Use `spec-architect` / `spec-and-contract-first` for specs and `track-plan` / `track-status` / `track-revert` under `SPECS/<track-id>/plan.md` before multi-file implementation.
- **Single-Task Loop Mode (Ralph Loop adaptation):** Only run inside `track-plan` when explicitly requested, one `[ ]` task per iteration, with a max-iteration cap, verification gate, and no auto-commits.
- **CodeRabbit:** Configured via `.coderabbit.yaml` for PR-level security (OWASP Top 10:2025) and logic reviews.
- **Mobbin:** Manual reference screenshots attached by the user when building/refactoring a screen, mapped to repo design tokens (`DESIGN.md`, `design-system-tokens`, `ui-accessibility-and-states`).

