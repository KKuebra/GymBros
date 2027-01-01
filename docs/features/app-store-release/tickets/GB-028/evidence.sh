#!/bin/sh
# Tester run for GB-028, executed in the validation container (service `mobile`, which has all
# node_modules volumes). Uses its own databases, so the shared ones stay untouched.
cd /workspace || exit 1

step() {
  echo
  echo "=== $1"
}
result() {
  echo "--- exit $1: $2"
}

step "versions"
node -v

step "npm ci"
npm ci >/tmp/ci.log 2>&1
result $? "npm ci"

BASE_URL="${DATABASE_URL%/*}"
SUITE_DB="gb028_tester_suite_$$"
DIST_DB="gb028_tester_dist_$$"
sql() {
  node -e 'const {Client}=require("pg");(async()=>{const c=new Client({connectionString:process.argv[1]});await c.connect();const r=await c.query(process.argv[2]);if(r.rows?.length)console.log(JSON.stringify(r.rows));await c.end()})()' "$1" "$2"
}
sql "$DATABASE_URL" "CREATE DATABASE $SUITE_DB"
sql "$DATABASE_URL" "CREATE DATABASE $DIST_DB"

npm run build:shared >/tmp/shared.log 2>&1
result $? "build:shared"

export DATABASE_URL="$BASE_URL/$SUITE_DB"
npm run db:migrate:deploy -w @gymbro/api >/tmp/migrate.log 2>&1
result $? "migrate (suite database)"

step "npm run lint"
npm run lint 2>&1 | tail -30
npm run lint >/dev/null 2>&1
result $? "npm run lint"

step "prettier on changed files"
npx prettier --check apps/api/src/database/seed apps/api/test/seed-gyms.integration-spec.ts apps/api/test/support
result $? "prettier"

step "npm test"
npm test >/tmp/unit.log 2>&1
code=$?
grep -E "^(Tests:|Test Suites:)|●|FAIL|^# (pass|fail)" /tmp/unit.log | head -60
result $code "npm test"

step "integration tests"
npm run test:integration -w @gymbro/api >/tmp/integration.log 2>&1
code=$?
grep -E "^(Tests:|Test Suites:)|●|FAIL|PASS" /tmp/integration.log | head -60
result $code "test:integration"

step "gym seed integration, verbose"
npm run test:integration -w @gymbro/api -- seed-gyms --verbose 2>&1 | grep -E "✓|✕|√|×|Tests:|●" | head -40

step "build and seed from dist (as the deploy does)"
npm run build -w @gymbro/api >/tmp/build.log 2>&1
result $? "build"
export DATABASE_URL="$BASE_URL/$DIST_DB"
export JWT_SECRET="tester-jwt-secret-0123456789-abcdefgh"
export CODE_HMAC_SECRET="tester-code-secret-0123456789-abcdefgh"
npm run db:migrate:deploy -w @gymbro/api >/tmp/migrate2.log 2>&1
result $? "migrate (dist database)"
COUNTS="SELECT source, country_code, status, is_wellpass, count(*)::int AS n FROM gyms GROUP BY 1,2,3,4 ORDER BY 1,2"
for run in 1 2; do
  start=$(date +%s)
  npm run db:seed:gyms -w @gymbro/api 2>&1 | grep -E "GymSeeder|Error"
  echo "run $run took $(($(date +%s) - start)) s"
  sql "$DATABASE_URL" "$COUNTS"
done

step "seed in production mode"
NODE_ENV=production MAIL_TRANSPORT=smtp SMTP_HOST=smtp.invalid SMTP_USER=u SMTP_KEY=k \
  node apps/api/dist/database/seed/seed-gyms.js >/tmp/prod.log 2>&1
result $? "production seed"
grep -E "GymSeeder|Error" /tmp/prod.log

step "missing and broken data file"
DATA=apps/api/dist/database/seed/osm/gyms.osm.json
cp "$DATA" /tmp/gyms.backup.json
rm "$DATA"
(cd apps/api && node dist/database/seed/seed-gyms.js 2>&1 | grep -E "Error|file")
(cd apps/api && node dist/database/seed/seed-gyms.js >/dev/null 2>&1)
result $? "seed without file (expected non-zero)"
echo 'SECRETCONTENT {' >"$DATA"
(cd apps/api && node dist/database/seed/seed-gyms.js >/tmp/broken.log 2>&1)
result $? "seed with invalid JSON (expected non-zero)"
grep -E "Error" /tmp/broken.log
echo "lines quoting file content: $(grep -c SECRETCONTENT /tmp/broken.log)"
cp /tmp/gyms.backup.json "$DATA"

step "osm:extract refuses production (AC-6)"
(cd apps/api && NODE_ENV=production node dist/database/seed/osm/extract-osm-gyms.js 2>&1 | head -5)
(cd apps/api && NODE_ENV=production node dist/database/seed/osm/extract-osm-gyms.js >/dev/null 2>&1)
result $? "extract in production (expected 1)"

step "committed data"
node -e '
const d = require("./apps/api/src/database/seed/osm/gyms.osm.json");
const r = d.rows;
const n = (f) => r.filter(f).length;
console.log(d.extractedAt, JSON.stringify(d.counts));
for (const c of ["DE", "TH"]) console.log(c, "rows", n((x) => x[4] === c), "without city", n((x) => x[4] === c && x[3] === null));
console.log("duplicate keys", r.length - new Set(r.map((x) => x[0] + x[1])).size);
console.log("untrimmed names", n((x) => x[2] !== x[2].trim()));
console.log("city Muenchen", n((x) => x[3] === "München"), "city Bayern", n((x) => x[3] === "Bayern"), "city Landkreis*", n((x) => /^Landkreis/.test(x[3] ?? "")));
console.log("names with e-mail", n((x) => /\S+@\S+\.\w+/.test(x[2])), "with phone number", n((x) => /\d[\d \/-]{8,}/.test(x[2])));
'

step "cleanup"
sql "$BASE_URL/agentic" "DROP DATABASE $SUITE_DB WITH (FORCE)"
sql "$BASE_URL/agentic" "DROP DATABASE $DIST_DB WITH (FORCE)"
echo done
