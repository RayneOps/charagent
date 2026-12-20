#!/usr/bin/env bash
# Run as the restricted operations account with a dedicated restic repository.
set -euo pipefail
umask 077
export RESTIC_REPOSITORY="${BACKUP_REPOSITORY:?}" RESTIC_PASSWORD="${BACKUP_PASSWORD:?}"
compose=(docker compose -f compose.production.yaml)
case "${1:-}" in
  backup)
    "${compose[@]}" exec -T db sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' |
      restic backup --stdin --stdin-filename charagent.dump --tag charagent --quiet
    restic check --quiet
    restic forget --tag charagent --keep-daily "${BACKUP_RETENTION_DAYS:-14}" --prune --quiet
    ;;
  age)
    restic snapshots --json --tag charagent --latest 1 |
      python3 -c 'import json,sys,datetime as d; rows=json.load(sys.stdin); sys.exit(0 if rows and d.datetime.now(d.timezone.utc)-d.datetime.fromisoformat(rows[-1]["time"].replace("Z","+00:00"))<d.timedelta(hours=26) else 1)'
    ;;
  drill)
    id=$(docker run --network none --rm -d -e POSTGRES_HOST_AUTH_METHOD=trust postgres:15-alpine)
    trap 'docker stop "$id" >/dev/null' EXIT
    for i in {1..60}; do docker exec "$id" pg_isready -U postgres >/dev/null && break; sleep 1; done
    docker exec "$id" createdb -U postgres isolated_restore
    restic dump --tag charagent latest /charagent.dump |
      docker exec -i "$id" pg_restore --no-owner --no-acl -U postgres --exit-on-error -d isolated_restore
    docker exec "$id" psql -U postgres -d isolated_restore -v ON_ERROR_STOP=1 -c 'select version_num from alembic_version; select count(*) from organizations;'
    ;;
  *) echo "Use backup, age or drill" >&2; exit 2;;
esac
