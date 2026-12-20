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

# Backend tests against a dedicated Postgres test database (never the dev database).
test:
	docker compose exec -T db psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname='rayneops_chat_test'" | grep -q 1 || \
	  docker compose exec -T db psql -U postgres -c "CREATE DATABASE rayneops_chat_test"
	docker compose exec -T -e TEST_DATABASE_URL=postgresql+psycopg2://postgres:postgres@db:5432/rayneops_chat_test api python -m pytest -q

test-sqlite:
	docker compose exec -T api python -m pytest -q

web-check:
	cd apps/web && npm run typecheck && npm run build

e2e:
	cd apps/web && npx playwright test

# WARNING: deletes this app's local database and redis volumes.
clean:
	docker compose down -v
