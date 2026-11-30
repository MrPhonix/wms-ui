# Design

## Interpretation of the brief
- A1 is a transient transfer point: nothing is stored there. Loading = palletize at A1 then move to a storage cell; unloading = move the pallet back to A1, after which it leaves stock.
- 24 storage cells, one pallet each. Operations are instantaneous; the shuttle is a single record with status and battery shown read-only.
- Every logged-in user can view the map, pallet details and shuttle. Auditors are read-only plus the dashboard. Technicians load/unload. Admins can do everything and manage auditor/technician accounts.

## Architecture
```
React (Vite) ── HTTPS + "Authorization: Token" ──> Django REST Framework ──> SQLite (local) / PostgreSQL (hosted)
 TanStack Query polls /api/locations/ every 3 s
```
- **API** (`wms-api/core`): models, serializers (validation), permission classes, views, `seed_demo` command, `services.py` (snapshot recording).
- **UI** (`wms-ui/src`): `api.ts` (fetch wrapper, error mapping), `auth/` (context + role helpers), `components/` (grid, dialogs, layout, route guard), `pages/`.

## Data model
| Model | Key fields | Notes |
|---|---|---|
| `User` | `AbstractUser` + `role` (admin/auditor/technician) | single role per user |
| `Location` | `code` (A1–E5, unique), `row`, `column`, `is_transfer_point` | 25 rows seeded |
| `Pallet` | `pallet_number`, `barcode`, `item_name`, `quantity`, `location` (nullable FK), `status` (stored/unloaded), loaded/unloaded at/by | kept after unload for audit |
| `StockMovement` | `action`, `pallet`, `location`, `performed_by`, `timestamp` | audit log, shown on dashboard |
| `Shuttle` | `identifier`, `status`, `battery_percent` (0–100) | one seeded record |
| `OccupancySnapshot` | `date` (unique), `occupied`, `free` | daily history for the chart |

Database constraints (partial unique indexes, work on SQLite and Postgres):
- at most one **stored** pallet per location;
- a **stored** pallet number is unique (numbers can be reused after unload).

## Permissions
| Action | Admin | Auditor | Technician |
|---|---|---|---|
| View map, pallet details, shuttle | ✓ | ✓ | ✓ |
| Load / unload | ✓ | — | ✓ |
| Dashboard (stats, history, recent activity) | ✓ | ✓ | — |
| User administration | ✓ | — | — |

Enforced by DRF permission classes (`IsAdmin`, `IsAuditorOrAdmin`, `IsTechnicianOrAdmin`) on every view; the UI only mirrors them (hidden buttons/links, "Access denied" route guard). Default DRF permission is `IsAuthenticated`; only `/health/` and login are public.

## Key workflows
**Load** `POST /api/pallets/load/`
1. Serializer validates format: pallet number `[A-Za-z0-9-]{1,50}` (uppercased), barcode `[A-Za-z0-9]{4,64}`, non-blank trimmed item name, integer quantity 1–10 000, destination exists and is not A1 → **400** with per-field errors.
2. In `transaction.atomic()` the destination row is locked (`select_for_update`), then: cell occupied → **409**; pallet number already stored → **409**.
3. Create pallet + `StockMovement`, update today's snapshot. An `IntegrityError` from the DB constraints (a race that slipped past the checks) is also returned as **409**.

**Unload** `POST /api/locations/<code>/unload/`: A1 → 400, empty cell → 409; otherwise the pallet becomes `unloaded`, `location = NULL`, unloaded at/by recorded, movement logged, snapshot updated. The UI asks for confirmation first.

**Users:** admins create auditors/technicians, change their role, reset passwords (Django password validators + no whitespace) and remove access. "Remove access" is a soft delete (`is_active = False`) so history keeps the username; it also deletes the user's token so they are logged out immediately. Admin accounts cannot be changed via the API, which prevents self-demotion or removing the last admin.

**Auth:** DRF token stored in `localStorage`. Any 401 clears the session; a `storage` event listener keeps multiple tabs in sync.

## Validation and failure handling (summary)
| Situation | Result |
|---|---|
| Invalid/missing load fields | 400, field errors shown under inputs (client validates first too) |
| Load into occupied cell / duplicate stored pallet number | 409, message in dialog, map refetched |
| Two simultaneous loads to one cell | row lock + DB constraint → second gets 409 |
| Unload empty cell / A1 | 409 / 400, toast, map refetched |
| Wrong role | 403 from API; UI hides the action |
| Deactivated user or reset password | token deleted → next request 401 → login page |
| API unreachable | "Cannot reach the server" message; map keeps last known state with a warning |
| Double submit | buttons disabled and dialogs locked while a request is pending |

## Real-time updates
TanStack Query polls `/api/locations/` every 3 s (requirement: within 5 s), pausing while the tab is hidden. After the user's own load/unload the query is invalidated, so the change appears immediately. Polling was chosen over WebSockets for simplicity on free hosting.

## Historical occupancy chart
- **Daily value = end-of-day occupied and free storage count** (stacked bar, always totals 24).
- Every load and unload upserts today's `OccupancySnapshot`, so the last write of a day is its end-of-day value.
- A past day without a snapshot had no movements, so its value is **carried forward** from the previous snapshot (`source: "carried"`). Days before any snapshot return `null` (shown as a gap, never invented).
- **Today** is always the live count from current stock.
- **Sample data:** `seed_demo` creates fixed values for the six days before the seed date (`[9, 11, 10, 13, 12, 8]` occupied) so the chart is reproducible. These are synthetic and do not match the six demo pallets; real movements after seeding overwrite/extend the history.
- Day boundaries use `DJANGO_TIME_ZONE` (default `Asia/Kolkata`).

## Seeding
`seed_demo` is idempotent and safe to repeat: `update_or_create` for locations, `get_or_create` for shuttle and history, demo users created or updated from `EVAL_*` (password re-set each run, skipped with a warning if unset), demo pallets only placed if their cell is free and number unused. It never deletes data. There is no destructive reset command.

## Local vs hosted
| | Local | Hosted |
|---|---|---|
| DB | SQLite at `SQLITE_PATH` | Neon Postgres via `DATABASE_URL` |
| Row lock | `select_for_update` is a no-op on SQLite (SQLite serialises writes); DB constraints still apply | real row lock |
| Static files | Django dev server | `collectstatic` + WhiteNoise |
| Seed | run manually / via `evaluation.json` | runs in Render build command |

## Trade-offs and deferred work
- Token in `localStorage` is simple but exposed to XSS; httpOnly cookies + CSRF would be safer in production.
- Polling instead of WebSockets/SSE.
- Snapshots only change through the app's load/unload flow; direct DB edits are not reflected in history.
- No pagination (24 cells; pallet list capped at 200 rows).
- Concurrency verified through constraints and unit tests, not a true parallel load test on Postgres.
- Deferred: shuttle status editing/simulation, pallet move between cells, CSV export, audit-log page, mobile-viewport E2E tests.