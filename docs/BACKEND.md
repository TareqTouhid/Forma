# Forma backend

Forma now runs as a small real application: a SQLite database holds the data, a Python API reads and writes it, and the UI loads and saves through that API instead of keeping everything in browser memory.

## Run it

```
python3 server/forma_server.py          # http://127.0.0.1:8765, creates server/data/forma.db on first start
```

No packages to install (Python 3.9+ standard library only). The first start loads the demo data from `server/seed/state.json` into the database. After that the database is the source of truth and survives restarts.

Settings (environment variables): `FORMA_DB`, `FORMA_HOST`, `FORMA_PORT`, `FORMA_WRITE_KEY` (if set, every write needs header `X-Forma-Key`), `FORMA_ALLOW_RESET=0` to disable reset.

## What is stored where

| Table | Holds |
|---|---|
| `rfqs`, `offers`, `purchase_orders`, `companies` | One row per record with indexed columns (status, rfq, supplier, amount, city...) plus the full record as JSON |
| `records` | Every other collection that has ids (awards, invoices, receipts, disputes, tickets, einvoices...) |
| `kv` | Settings, keyed objects and lists without ids |
| `state_keys` | A revision number per top-level key, used to detect two sessions overwriting each other |
| `audit_log` | Written by the server on every create, update and delete: time, role, record, before and after |

Per-browser preferences (role, theme, language, signed-in flag) stay in the browser and are not shared.

## API

- `GET /api/health`, `GET /api/state`, `GET /api/export`, `GET /api/audit?collection=rfqs&record_id=RFQ-0042`
- `PUT /api/state/<key>` with `{value, base_rev}`: what the UI uses. Only changed rows are written; a stale `base_rev` gets `409`.
- `GET/POST /api/c/<collection>`, `GET/PUT/PATCH/DELETE /api/c/<collection>/<id>`: record level access, filters like `?status=Open`.
- `POST /api/admin/reset` with header `X-Confirm: reset`: re-seeds the demo data (this is what the Reset demo button calls).

## How the UI talks to it

`forma-live/forma-sync.js` loads state from `/api/state` at start, sends every `save()` to the API after a short delay, polls every 8 seconds for changes made elsewhere, and queues writes if the server is unreachable. A badge at the bottom left shows the state: saved, saving, unreachable, or local demo mode. Served from anywhere without the API (a file, static hosting, the Claude artifact viewer) it falls back to the old browser-only behaviour and the badge says so.

Rebuild the page after editing sources: `python3 forma-live/build_live.py`. Regenerate the seed from the current demo: `node server/tools/dump_seed.js` (needs Playwright; strips the per-browser keys).

## Tests

```
python3 -m unittest discover -s tests -v     # 10 API tests
node tests/e2e.js                            # browser test: create via the form, fresh browser sees it, restart, offline queue, reset
```

## What this is not (yet)

- **No real accounts or authorization.** Anyone who can reach the server can switch role in the UI and write. The login, 2FA and permission screens are still the simulated ones. `FORMA_WRITE_KEY` is a single shared secret, not user auth.
- **Roles are not enforced by the server.** The role is recorded in the audit log but not checked.
- **Business rules (state machines, approval limits) still run in the browser.** The server stores what it is sent, so a hand-written API call can skip them.
- **Single SQLite file.** Fine for one server and a demo audience, not for many writers or for hosting on a read-only or ephemeral disk. Moving to hosted Postgres means swapping the storage functions in `forma_server.py`; the API and the UI would not change.
- **Still simulated:** payments, OTP, e-invoicing provider events and AI (rule-based, no model).
- Demo data is fictional.
