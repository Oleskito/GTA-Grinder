COMPOSE := docker compose -f backend/docker-compose.yml $(if $(wildcard .env),--env-file .env,)

.PHONY: up down logs migrate seed export lint test

up:
	$(COMPOSE) up -d --build

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f

migrate:
	$(COMPOSE) run --rm backend alembic upgrade head

seed:
	$(COMPOSE) run --rm backend python -m scripts.seed

export:
	$(COMPOSE) run --rm backend python -m scripts.export_static

lint:
	$(COMPOSE) run --rm --no-deps backend ruff check .
	$(COMPOSE) run --rm --no-deps backend ruff format --check .

test:
	$(COMPOSE) run --rm --no-deps backend pytest
