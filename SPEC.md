# GTAGRINDER.COM — Project Specification

## 1. Overview
**gtagrinder.com** is an independent, fast, bilingual (EN / PL) community database and interactive companion tool for *Grand Theft Auto VI* (and future *GTA Online* updates).

The architecture uses a **Local-First Backend + Static Production Frontend** pipeline:
- **Local Backend (Source of Truth):** Python, FastAPI, PostgreSQL, SQLAlchemy, Alembic, Pydantic, Docker Compose. Used to manage relational data, validate schemas, run tests, and export static JSON datasets (`export_static.py`).
- **Production Frontend (Cloudflare Pages):** Astro, React Islands, TypeScript, Tailwind CSS, shadcn/ui, Lucide. Generates ultra-fast static HTML for SEO, hydrating React only for interactive tools.

---

## 2. Repository Structure (Monorepo)
```text
GTA-Grinder/
├── .github/workflows/ci.yml
├── backend/
│   ├── alembic/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── main.py
│   ├── scripts/
│   │   ├── seed.py
│   │   └── export_static.py
│   ├── tests/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── pyproject.toml
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   └── AdSlot.astro
│   │   ├── data/               # Generated JSON files from backend
│   │   ├── i18n/               # en.json, pl.json
│   │   ├── islands/            # Interactive React components
│   │   ├── layouts/
│   │   └── pages/
│   │       ├── index.astro
│   │       ├── weapons.astro
│   │       ├── vehicles.astro
│   │       ├── tracker.astro
│   │       ├── cheats.astro
│   │       ├── roi.astro
│   │       └── pl/             # Polish localized routes
│   └── package.json
├── .env.example
├── .gitignore
├── AGENTS.md
├── Makefile
├── README.md
└── SPEC.md
```

---

## 3. Core MVP Modules & Routing
All routes must exist in English (`/`) and Polish (`/pl/`):

1. **Hub (`/`, `/pl/`)**
   - Compact overview of all 5 tools + quick summary of the user's current 100% completion progress (read from `localStorage`).
2. **Weapons & Loadout Builder (`/weapons`, `/pl/weapons`)**
   - Filterable data table of weapons (class, ammo, DPS, reload, base price).
   - Interactive attachment selector (many-to-many relation in PostgreSQL) calculating total loadout cost and stat deltas.
3. **Vehicle Directory (`/vehicles`, `/pl/vehicles`)**
   - Sortable/filterable table of vehicles (model, class, dealership, base price, top speed).
4. **100% Progress Tracker (`/tracker`, `/pl/tracker`)**
   - Categorized checklist (Story Missions, Collectibles, Stunt Jumps, Random Encounters, Trophies) with a segmented progress bar.
   - Persisted in `localStorage`.
   - **Cross-device Sync Code:** Export/import state as a compact Base64 string encoding only schema version and completed IDs: `{"v":1,"done":[1,4,12]}`.
5. **Cheats Directory (`/cheats`, `/pl/cheats`)**
   - Searchable list of cheat codes with a platform toggle (PS5 / Xbox / PC) and one-click copy button.
6. **ROI / Business Calculator (`/roi`, `/pl/roi`)**
   - Interactive calculator comparing setup costs, hourly income, and payback time for in-game businesses/activities.

---

## 4. Layout & Ad Slot Architecture
The layout must reserve non-intrusive ad slots via a reusable `AdSlot` component without degrading usability or causing Cumulative Layout Shift (CLS):
- **Desktop (`xl` / >= 1280px):** Fixed-width left and right side rails (`160px` wide) positioned strictly **outside** the centered main content container (`max-w-6xl`). Ads must never overlap tables, sidebars, or interactive controls.
- **Mobile & Tablet (`< 1280px`):** Side rails are hidden. Render non-sticky horizontal banner slots at the **top** (below the navbar) and **bottom** (above the footer) of the main content.
- **Rules:** Always reserve explicit `min-height` on ad containers to prevent layout shift. No popups, no interstitials, no sticky floating overlays.

---

## 5. Seed Data Policy (MVP)
For initial development, `backend/scripts/seed.py` must populate **10–15 realistic sample records per table** (with both `_en` and `_pl` fields) to verify the full `PostgreSQL -> Pydantic -> JSON -> Astro` pipeline. Real game values will be updated incrementally by the owner.

---

## 6. Implementation Phases
Execute strictly one phase at a time:
- **Phase 1:** Docker Compose (`postgres` + `backend`), FastAPI `/health` endpoint, `.env.example`, and `Makefile` (`up`, `down`, `test`, `lint`).
- **Phase 2:** SQLAlchemy models, Alembic initial migration, `seed.py`, and `export_static.py` (Pydantic validation -> `frontend/src/data/*.json`).
- **Phase 3:** Astro + React Islands + Tailwind CSS setup, `Vice Editorial` theme tokens, `Layout.astro` with `AdSlot` rails/banners, `favicon.svg`, and `EN / PL` routing.
- **Phase 4:** Implement the 5 MVP modules one by one (1 module = 1 isolated commit).
- **Phase 5:** Backend tests (`pytest`), linting (`ruff`), frontend build check, and GitHub Actions workflow (`.github/workflows/ci.yml`).