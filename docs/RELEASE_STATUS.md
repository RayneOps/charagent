# CharAgent release journal

Branch feature/charagent-v1 from 4f4aeb5, also origin/main. No deployment or external activation.
Baseline in apps/api with TEST_DATABASE_URL set to a new SQLite file, python -m pytest -q --tb=line passed 41. In apps/web npm.cmd run typecheck completed. gitleaks git --redact --no-banner found no leaks.
Next verify cookie sessions, sales and isolated demo. Keep live pilot and paid launch closed pending acceptance.

## Implementation checkpoint
Local branch only. Origin was already populated. No provider calls, tenant activation, deployment or funds movement.
Implemented sample and manual deals, cookie sessions, identity links, team, queue and cohort reports, reminder tick, knowledge publishing, receipt quarantine, test channel path and hosted checkout contracts. Production release remains closed.
Checks so far in apps/api using a fresh TEST_DATABASE_URL each time, python -m pytest -q --tb=line passed 53, then five Cloud API fixture tests passed. python check_upgrade.py passed fresh and populated PostgreSQL 16 plus isolated native restore through 0007. In apps/web npm.cmd run typecheck and npm.cmd run build passed, then node node_modules/@playwright/test/cli.js test --reporter=list passed six after selectors were updated. Rerun final tree. No provider sandbox or encrypted off-host restore result.
Next review the acceptance gaps, especially identity eligibility, automated billing, AI evidence validation and safe channel activation.
