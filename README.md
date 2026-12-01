# GTAGRINDER.COM

An independent, bilingual (EN / PL) community database and companion tool for *Grand Theft Auto VI*. Built as a full-stack portfolio project combining a containerized Python/PostgreSQL data pipeline with a static-first Astro + React frontend.

## Tech Stack
- **Backend & Data Pipeline (Local):** Python, FastAPI, PostgreSQL, SQLAlchemy, Alembic, Pydantic, pytest, ruff, Docker Compose
- **Frontend (Production):** Astro, React Islands, TypeScript, Tailwind CSS, shadcn/ui, Lucide
- **CI/CD & Hosting:** GitHub Actions, Cloudflare Pages, Makefile

## Core Modules
- **Weapons & Loadout Builder:** Filterable arsenal table with attachment cost/stat calculations.
- **Vehicle Directory:** Searchable vehicle price list and dealership database.
- **100% Progress Tracker:** Checklist with `localStorage` persistence and Base64 cross-device sync code.
- **Cheats Directory:** Platform-specific cheat codes (PS5 / Xbox / PC) with one-click copy.
- **ROI Calculator:** Payback and hourly income comparison tool.

## Project Architecture
Relational data is managed locally in PostgreSQL via FastAPI and Alembic migrations, validated with Pydantic, and exported to static JSON files consumed by Astro at build time for maximum performance and SEO.

## Legal Disclaimer
`gtagrinder.com` is an unofficial, independent fan-made project and is not affiliated with, endorsed by, or connected to Rockstar Games or Take-Two Interactive.