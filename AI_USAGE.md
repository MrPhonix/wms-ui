# AI usage

## Tools
- **Claude (Anthropic), claude.ai chat**, used as a support assistant when I was stuck.
- VS Code with Pylance/ESLint; no AI editor extension or autonomous agent.

## How I worked with it
I wrote the bulk of the code myself. I used the assistant in three main ways:
1. **Initial workflow:** at the start, I discussed the brief with it to settle the step-by-step build order (data model → API → auth/roles → frontend → tests → deployment).
2. **When stuck:** I asked for explanations or a reference snippet for specific problems, such as DRF permission classes, row locking for concurrent loads, and Playwright setup. I then adapted the snippet to my code.
3. **Error fixing:** I pasted tracebacks and console errors to help diagnose them, then applied and verified the fixes myself.

| Area | Me | Assistant |
|---|---|---|
| Planning | Finalised stack, data model, endpoints and validation rules | Helped outline the initial workflow and discussed trade-offs |
| Backend | Wrote models, serializers, permissions, views, seed command and API tests | Explained concepts and helped debug errors when I was stuck |
| Frontend | Built the API client, auth context, pages and components; tested every role and screen | Helped with specific bugs (e.g. multi-tab session issue) |
| Tests | Wrote and ran the Django tests and Playwright suite, debugged failures | Helped with Playwright setup and some failing-test diagnosis |
| Deployment | Set up Neon, Render and Vercel, env vars and hosted passwords; verified live logins | Answered config questions when deploys failed |
| Docs | Wrote the docs and checked them against the code | Helped tidy wording |

## How I verified the output
- `python manage.py check` and the Django test suite after each backend step (17 tests passing).
- Ran `seed_demo` twice and compared record counts to confirm idempotency.
- Checked serializer validation with invalid input in the Django shell.
- Polling: changed a pallet directly in the database and watched the open map update without a reload.
- Playwright suite run twice in a row (9/9 both times).
- Logged in as all three demo users locally and on the hosted site.

## Bugs and corrections found during my testing
- **Multi-tab stale session (found while testing user creation):** logging in/out in another tab left a tab showing the old user while its requests had no token. Fixed by clearing the session on any 401 and syncing tabs via the `storage` event (debugged with the assistant's help).
- **Missing day in the history chart (found the day after seeding):** nothing recorded new days, so a gap appeared. I changed the design so every load/unload records today's snapshot and days without movements carry the previous value forward. I also added two tests.
- A new test failed after that change. Using `inspect.getsource`, I found the new code was in the wrong view. This also showed that the stats test only checked the status code, so the E2E suite now asserts occupied + free = 24.
- Environment fixes: system Python was 3.9 (switched venv to 3.12); removed a leftover `dj_database_url.config()` line; resolved Pylance warnings; re-committed after an unstaged first push; removed a duplicated Playwright helper; installed Chromium for Playwright; re-created `VITE_API_BASE_URL` on Vercel as a non-secret config value.

## Remaining uncertainty
- Concurrent loads rely on row locks (Postgres) and database constraints; not load-tested with truly parallel requests.
- Mobile layout checked manually in a narrow window, not on many real devices.
- Free-tier hosting behaviour depends on provider terms.