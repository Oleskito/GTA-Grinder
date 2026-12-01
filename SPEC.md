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

## 5. Database Schema (PostgreSQL / SQLAlchemy 2.0)
All tables must use explicit types, primary keys, and unique `slug` identifiers for clean URLs and stable references. Localized text uses `_en` and `_pl` suffixes.

### `weapons`
- `id` (Integer, PK)
- `slug` (String, unique, indexed)
- `name_en`, `name_pl` (String)
- `category` (String: `pistol`, `smg`, `rifle`, `shotgun`, `sniper`, `heavy`, `melee`, `throwable`)
- `ammo_type` (String, nullable for melee)
- `mag_size` (Integer, nullable for melee)
- `base_price` (Integer)
- `dps` (Float, nullable)
- `damage`, `fire_rate`, `accuracy`, `range_stat` (Integer, 0–100 scale)
- `reload_time_sec` (Float, nullable)
- `unlock_requirement_en`, `unlock_requirement_pl` (String, nullable)

### `attachments` & `weapon_attachments` (Many-to-Many)
- **`attachments`**: `id` (PK), `slug` (unique), `name_en`, `name_pl`, `slot` (`muzzle`, `optic`, `magazine`, `grip`, `flashlight`, `finish`), `default_price` (Integer), `damage_delta` (Integer, default 0), `accuracy_delta` (Integer, default 0), `range_delta` (Integer, default 0), `mag_size_delta` (Integer, default 0)
- **`weapon_attachments`**: `weapon_id` (FK -> `weapons.id`, PK), `attachment_id` (FK -> `attachments.id`, PK), `price_override` (Integer, nullable — overrides `default_price` when set)

### `vehicles`
- `id` (Integer, PK)
- `slug` (String, unique, indexed)
- `manufacturer` (String)
- `model_name` (String)
- `vehicle_class` (String: `super`, `sports`, `muscle`, `suv`, `sedan`, `motorcycle`, `offroad`, `boat`, `aircraft`, `utility`)
- `dealership` (String, e.g. in-game website or `street_only`)
- `base_price` (Integer, nullable for non-purchasable vehicles)
- `top_speed_mph` (Float)
- `lap_time_sec` (Float, nullable)
- `drivetrain` (String: `RWD`, `AWD`, `FWD`, nullable for boats/aircraft)
- `seats` (Integer)
- `is_stealable` (Boolean, default false)

### `progress_items`
- `id` (Integer, PK — **must remain stable across re-seeds** for Base64 sync codes)
- `slug` (String, unique, indexed)
- `category` (String: `story_mission`, `strangers_freaks`, `collectible`, `stunt_jump`, `random_event`, `trophy`)
- `title_en`, `title_pl` (String)
- `description_en`, `description_pl` (Text, nullable)
- `region` (String, nullable)
- `required_for_100` (Boolean, default true)
- `is_missable` (Boolean, default false)
- `sort_order` (Integer)

### `cheats`
- `id` (Integer, PK)
- `slug` (String, unique, indexed)
- `category` (String: `player`, `weapons`, `vehicles`, `world`, `weather`)
- `effect_en`, `effect_pl` (String)
- `code_ps5`, `code_xbox`, `code_pc` (String, nullable)
- `phone_number` (String, nullable)
- `disables_trophies` (Boolean, default true)

### `businesses`
- `id` (Integer, PK)
- `slug` (String, unique, indexed)
- `name_en`, `name_pl` (String)
- `category` (String: `passive`, `active`, `heist`, `side_activity`)
- `base_setup_cost` (Integer)
- `upgrades_cost` (Integer, default 0)
- `hourly_income` (Integer)
- `is_passive` (Boolean, default false)
- `is_solo_friendly` (Boolean, default true)
- `notes_en`, `notes_pl` (Text, nullable)

---

## 6. Seed Data Policy (MVP)
For initial development, `backend/scripts/seed.py` must populate **10–15 realistic sample records per table** (with both `_en` and `_pl` fields) to verify the full `PostgreSQL -> Pydantic -> JSON -> Astro` pipeline. Real game values will be updated incrementally by the owner.

---

## 7. Implementation Phases
Execute strictly one phase at a time:
- **Phase 1:** Docker Compose (`postgres` + `backend`), FastAPI `/health` endpoint, `.env.example`, and `Makefile` (`up`, `down`, `test`, `lint`).
- **Phase 2:** SQLAlchemy models, Alembic initial migration, `seed.py`, and `export_static.py` (Pydantic validation -> `frontend/src/data/*.json`).
- **Phase 3:** Astro + React Islands + Tailwind CSS setup, `Vice Editorial` theme tokens, `Layout.astro` with `AdSlot` rails/banners, `favicon.svg`, and `EN / PL` routing.
- **Phase 4:** Implement the 5 MVP modules one by one (1 module = 1 isolated commit).
- **Phase 5:** Backend tests (`pytest`), linting (`ruff`), frontend build check, and GitHub Actions workflow (`.github/workflows/ci.yml`).