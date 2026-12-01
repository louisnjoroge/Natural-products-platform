#!/usr/bin/env bash
# Builds a fresh test database from the migration + sample data, then runs the tests.
# Usage: PGHOST=... PGPORT=... PGUSER=... db/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=${TEST_DB:-asili_test}
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
for f in db/tests/stub_supabase.sql supabase/migrations/*.sql supabase/seed.sql db/tests/tests.sql; do
  echo "-> $f"
  psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$f"
done
