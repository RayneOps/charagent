.PHONY: up down logs ps migrate test test-sqlite web-check e2e clean

up:
	docker compose up --build -d

down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps

migrate:
	docker compose exec api alembic upgrade head

# Fresh disposable Postgres with migration, restore and test databases.
test:
	cd apps/api && python check_upgrade.py

test-sqlite:
	docker compose run --rm --no-deps -v "$(CURDIR)/.env.example:/app/.env.example:ro" -e TEST_DATABASE_URL=sqlite:////tmp/charagent-test.db api python -m pytest -q -p no:cacheprovider

lint:
	ruff check --select E9,F63,F7,F82 apps/api

web-check:
	cd apps/web && npm run typecheck && npm run build

e2e:
	cd apps/web && npx playwright test

# WARNING: deletes this app's local database and redis volumes.
clean:
	docker compose down -v
