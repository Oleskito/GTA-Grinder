COMPOSE := docker compose -f backend/docker-compose.yml $(if $(wildcard .env),--env-file .env,)

.PHONY: up down logs lint test

up:
	$(COMPOSE) up -d --build

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f

lint:
	$(COMPOSE) run --rm --no-deps backend ruff check .
	$(COMPOSE) run --rm --no-deps backend ruff format --check .

test:
	$(COMPOSE) run --rm --no-deps backend pytest
