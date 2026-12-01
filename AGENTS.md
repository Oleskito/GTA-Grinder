# AGENTS.md — Engineering & Design Rules

You are working on **gtagrinder.com**, a portfolio-grade full-stack project. Follow these rules strictly.

## 1. Visual Design System ("Vice Editorial")
Avoid generic "AI-generated" aesthetics at all costs.
- **Color Palette:**
  - Primary Background: Warm off-white sand `#F5F3EE`
  - Surface / Table Header: `#EBE8E0` or pure white `#FFFFFF`
  - Primary Ink & Borders: Deep charcoal `#18181B`
  - Flat Accents (use sparingly on status badges, prices, progress bars, and active states only):
    - Coral Pink: `#FF3B7F`
    - Ocean Turquoise: `#14B8A6`
    - Warm Amber: `#F59E0B`
- **Geometry & Borders:**
  - Sharp edges only: `rounded-none` (or max `rounded-sm` / 2px for small tags).
  - Crisp `1.5px solid #18181B` borders for main module containers and `1px solid` dividers for table rows.
  - **FORBIDDEN:** `rounded-xl`, `rounded-2xl`, `shadow-lg`, drop shadows, glassmorphism, glowing hover effects, purple/blue gradients in UI chrome, and floating card animations (`hover:-translate-y-1`).
- **Typography:**
  - Bold, high-contrast uppercase sans-serif for headers and navigation.
  - **Monospace (`tabular-nums`)** for ALL numbers, prices (`$240,000`), stats, DPS, percentages, and cheat inputs.
- **Data Presentation:**
  - Prefer dense, scannable tables and compact lists over oversized empty cards.
  - Hover states should only change row background or border color crisply.
- **Ad Slots:**
  - Keep `AdSlot` placeholders strictly in desktop side rails (`xl:` and up) and mobile top/bottom banners. Never obstruct main content.

## 2. Language & Naming Conventions
- **100% English** for all code, file names, SQL tables/columns, variables, functions, comments, commit messages, and documentation.
- **Polish (`pl`)** is allowed **ONLY** in user-facing translation files (`frontend/src/i18n/pl.json`) and localized database columns (`name_pl`, `description_pl`).

## 3. Coding Standards
- **Backend (Python):**
  - Use Python 3.12+ type hints everywhere.
  - Validate all exported JSON data through Pydantic v2 schemas.
  - Format and lint with `ruff`. Write unit/integration tests with `pytest`.
  - Never hardcode credentials or secrets; use environment variables loaded from `.env`.
- **Frontend (Astro / React / TypeScript):**
  - Use strict TypeScript.
  - Keep pages static in Astro; use React (`client:load` or `client:visible`) **only** for interactive islands (filters, calculators, tracker).
  - Use `shadcn/ui` primitives stripped of rounded/shadow defaults, and `lucide-react` for icons.

## 4. Workflow & Safety Guardrails
- **Small, Focused Steps:** Implement only the requested phase or module. Do not refactor unrelated working files.
- **Dependency Control:** Do NOT add new Python (`pyproject.toml`) or Node (`package.json`) packages without asking the user first.
- **Verification:** After every change, state the exact verification command (`make test`, `make lint`, `npm run build`) and ensure it passes before finishing.

## 5. Git & GitHub Workflow
- **Default Branch:** The primary branch is `main`.
- **Commit Style:** Follow Conventional Commits (`feat(backend): ...`, `feat(frontend): ...`, `fix(...): ...`, `chore: ...`, `docs: ...`). All commit messages must be in English.
- **No Unattended Pushes:** NEVER run `git push`, `git push --force`, `git reset --hard`, or rewrite commit history automatically.
- **Human-in-the-Loop Commits:** Do NOT commit changes automatically unless explicitly asked. At the end of a task, run `git status` to verify no secrets (`.env`) or build artifacts are untracked/staged, summarize changed files, and suggest an exact `git commit -m "..."` message for the user.
- **Atomic Scope:** Keep changes strictly scoped to the current phase or module so `git diff` stays small and easy to review.