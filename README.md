# Forma

Procurement workspace demo (buyer, supplier, admin, evaluator and public roles). Single-file app, simulated AI, fictional data only.

- `forma-screens/Forma_2027_V03.html` base app
- `forma-ai/` simulated AI engine and sample data
- `forma-live/` demo data, P0 packs (`p0-a.js` to `p0-d.js`) and `build_live.py`, which produces `forma-live/index.html`
- `docs/P0-TRACKER.md` status of the 82 must-have requirements

Build: `cd forma-live && python3 build_live.py` (expects `forma-screens/` and `forma-ai/` as siblings).
