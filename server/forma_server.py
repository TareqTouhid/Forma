#!/usr/bin/env python3
"""Forma API server: SQLite database + REST API + static UI. Python standard library only.

Run:  python3 server/forma_server.py          (http://127.0.0.1:8765)
Env:  FORMA_DB (default server/data/forma.db), FORMA_HOST, FORMA_PORT, FORMA_WRITE_KEY (if set, writes need header X-Forma-Key),
      FORMA_ALLOW_RESET (default 1)

Storage model
  Collections of records that have an `id` are stored one row per record. The four core marketplace collections get
  their own tables with indexed columns (rfqs, offers, purchase_orders, companies); every other id-keyed collection goes
  to the generic `records` table. Anything else (scalars, settings, keyed objects, arrays without ids) goes to `kv`.
  `state_keys` holds a revision number per top-level key for optimistic concurrency. `audit_log` is written by the
  server on every change, independent of what the browser reports.
"""
import hashlib, http.server, json, os, re, socketserver, sqlite3, sys, threading, time
from urllib.parse import urlparse, parse_qs

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DB_PATH = os.environ.get('FORMA_DB', os.path.join(HERE, 'data', 'forma.db'))
SEED_PATH = os.path.join(HERE, 'seed', 'state.json')
UI_PATH = os.environ.get('FORMA_UI', os.path.join(ROOT, 'forma-live', 'index.html'))
WRITE_KEY = os.environ.get('FORMA_WRITE_KEY', '')
ALLOW_RESET = os.environ.get('FORMA_ALLOW_RESET', '1') != '0'
# Per-browser view preferences are not shared data: they stay in the browser.
VIEW_KEYS = {'role', 'theme', 'locale', 'actor', 'signedIn', 'buyerOrg', 'supplierOrg'}
# key -> (table, id field, indexed columns)
TYPED = {
    'rfqs': ('rfqs', 'id', ['status', 'category', 'city', 'deadline']),
    'offers': ('offers', 'id', ['rfq', 'supplier', 'status']),
    'orders': ('purchase_orders', 'id', ['rfq', 'supplier', 'status', 'amount']),
    'companies': ('companies', 'name', ['status', 'cr', 'city']),
}
SCHEMA = """
CREATE TABLE IF NOT EXISTS state_keys(key TEXT PRIMARY KEY, storage TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS records(collection TEXT NOT NULL, id TEXT NOT NULL, pos INTEGER NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL, PRIMARY KEY(collection,id));
CREATE TABLE IF NOT EXISTS rfqs(id TEXT PRIMARY KEY, pos INTEGER NOT NULL, status TEXT, category TEXT, city TEXT, deadline TEXT, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY, pos INTEGER NOT NULL, rfq TEXT, supplier TEXT, status TEXT, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS purchase_orders(id TEXT PRIMARY KEY, pos INTEGER NOT NULL, rfq TEXT, supplier TEXT, status TEXT, amount REAL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS companies(id TEXT PRIMARY KEY, pos INTEGER NOT NULL, status TEXT, cr TEXT, city TEXT, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log(seq INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, role TEXT, actor TEXT, collection TEXT NOT NULL, record_id TEXT, action TEXT NOT NULL, before TEXT, after TEXT);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);
CREATE INDEX IF NOT EXISTS ix_offers_rfq ON offers(rfq);
CREATE INDEX IF NOT EXISTS ix_orders_rfq ON purchase_orders(rfq);
CREATE INDEX IF NOT EXISTS ix_audit_coll ON audit_log(collection, record_id);
"""
_write_lock = threading.Lock()


class ApiError(Exception):
    def __init__(self, status, msg, **extra):
        super().__init__(msg)
        self.status, self.msg, self.extra = status, msg, extra


def now():
    return time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())


def dumps(v):
    return json.dumps(v, ensure_ascii=False, separators=(',', ':'), sort_keys=True)


def connect():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    c = sqlite3.connect(DB_PATH, timeout=15)
    c.row_factory = sqlite3.Row
    c.execute('PRAGMA journal_mode=WAL')
    c.execute('PRAGMA foreign_keys=ON')
    return c


def init_db():
    c = connect()
    c.executescript(SCHEMA)
    seeded = c.execute("SELECT value FROM meta WHERE key='seeded_at'").fetchone()
    c.commit()
    if not seeded:
        seed(c)
    c.close()


def seed(c, actor='seed'):
    with open(SEED_PATH, encoding='utf8') as f:
        state = json.load(f)
    for k, v in state.items():
        put_key(c, k, v, None, role='system', actor=actor, audit=False)
    c.execute("INSERT OR REPLACE INTO meta VALUES('seeded_at',?)", (now(),))
    c.execute("INSERT INTO audit_log(ts,role,actor,collection,action,after) VALUES(?,?,?,?,?,?)",
              (now(), 'system', actor, '*', 'seed', 'loaded %d keys from seed/state.json' % len(state)))
    c.commit()


def reset(c, actor='api'):
    for t in ['state_keys', 'kv', 'records', 'rfqs', 'offers', 'purchase_orders', 'companies', 'meta']:
        c.execute('DELETE FROM ' + t)
    c.commit()
    seed(c, actor)


def classify(key, value):
    """Return ('typed'|'records'|'kv', id_field)."""
    if isinstance(value, list) and value and all(isinstance(x, dict) for x in value):
        idf = TYPED[key][1] if key in TYPED else 'id'
        ids = [x.get(idf) for x in value]
        if all(isinstance(i, (str, int)) and str(i) != '' for i in ids) and len(set(map(str, ids))) == len(ids):
            return ('typed' if key in TYPED else 'records'), idf
    return 'kv', None


def _cols(key, item):
    return [item.get(col) if not isinstance(item.get(col), (dict, list)) else dumps(item.get(col)) for col in TYPED[key][2]]


def _table_rows(c, key, storage):
    if storage == 'typed':
        return c.execute('SELECT id,pos,data,rev FROM %s' % TYPED[key][0]).fetchall()
    return c.execute('SELECT id,pos,data,rev FROM records WHERE collection=?', (key,)).fetchall()


def _audit(c, role, actor, coll, rid, action, before, after):
    c.execute('INSERT INTO audit_log(ts,role,actor,collection,record_id,action,before,after) VALUES(?,?,?,?,?,?,?,?)',
              (now(), role, actor, coll, rid, action, before, after))


def get_rev(c, key):
    r = c.execute('SELECT rev FROM state_keys WHERE key=?', (key,)).fetchone()
    return r['rev'] if r else 0


def put_key(c, key, value, base_rev, role='', actor='', audit=True):
    """Replace one top-level state key, writing only the rows that changed. Returns (new_rev, changed_row_count)."""
    if key in VIEW_KEYS:
        raise ApiError(400, "'%s' is a per-browser view preference and is not stored on the server" % key)
    if not re.fullmatch(r'[A-Za-z0-9_]{1,64}', key):
        raise ApiError(400, 'bad key')
    cur = c.execute('SELECT storage,rev FROM state_keys WHERE key=?', (key,)).fetchone()
    if base_rev is not None and cur and cur['rev'] != base_rev:
        raise ApiError(409, 'conflict: %s changed on the server (server rev %d, yours %s)' % (key, cur['rev'], base_rev),
                       key=key, server_rev=cur['rev'])
    storage, idf = classify(key, value)
    ts, changes = now(), 0
    old_storage = cur['storage'] if cur else None
    if old_storage and old_storage != storage:  # shape changed: drop the old representation
        _drop_storage(c, key, old_storage)
        changes += 1
    if storage == 'kv':
        new = dumps(value)
        row = c.execute('SELECT value FROM kv WHERE key=?', (key,)).fetchone()
        if not row or row['value'] != new:
            c.execute('INSERT OR REPLACE INTO kv VALUES(?,?)', (key, new))
            changes += 1
            if audit:
                _audit(c, role, actor, key, None, 'update' if row else 'create', row['value'] if row and len(row['value']) < 4000 else None,
                       new if len(new) < 4000 else '(%d bytes)' % len(new))
    else:
        existing = {r['id']: r for r in _table_rows(c, key, storage)} if old_storage == storage else {}
        seen = set()
        for pos, item in enumerate(value):
            rid = str(item[idf])
            seen.add(rid)
            data = dumps(item)
            ex = existing.get(rid)
            if ex and ex['data'] == data:
                if ex['pos'] != pos:
                    _setpos(c, key, storage, rid, pos)
                continue
            _upsert(c, key, storage, rid, pos, item, data, (ex['rev'] + 1) if ex else 1, ts)
            changes += 1
            if audit:
                _audit(c, role, actor, key, rid, 'update' if ex else 'create', ex['data'] if ex else None, data)
        for rid, ex in existing.items():
            if rid not in seen:
                _delete(c, key, storage, rid)
                changes += 1
                if audit:
                    _audit(c, role, actor, key, rid, 'delete', ex['data'], None)
    rev = (cur['rev'] + (1 if changes else 0)) if cur else 1
    c.execute('INSERT OR REPLACE INTO state_keys VALUES(?,?,?,?)', (key, storage, rev, ts if changes or not cur else (c.execute('SELECT updated_at FROM state_keys WHERE key=?', (key,)).fetchone()['updated_at'])))
    return rev, changes


def _upsert(c, key, storage, rid, pos, item, data, rev, ts):
    if storage == 'typed':
        table = TYPED[key][0]
        cols = TYPED[key][2]
        c.execute('INSERT OR REPLACE INTO %s(id,pos,%s,data,rev,updated_at) VALUES(?,?,%s?,?,?)' % (table, ','.join(cols), '?,' * len(cols)),
                  [rid, pos] + _cols(key, item) + [data, rev, ts])
    else:
        c.execute('INSERT OR REPLACE INTO records VALUES(?,?,?,?,?,?)', (key, rid, pos, data, rev, ts))


def _setpos(c, key, storage, rid, pos):
    if storage == 'typed':
        c.execute('UPDATE %s SET pos=? WHERE id=?' % TYPED[key][0], (pos, rid))
    else:
        c.execute('UPDATE records SET pos=? WHERE collection=? AND id=?', (pos, key, rid))


def _delete(c, key, storage, rid):
    if storage == 'typed':
        c.execute('DELETE FROM %s WHERE id=?' % TYPED[key][0], (rid,))
    else:
        c.execute('DELETE FROM records WHERE collection=? AND id=?', (key, rid))


def _drop_storage(c, key, storage):
    if storage == 'kv':
        c.execute('DELETE FROM kv WHERE key=?', (key,))
    elif storage == 'typed':
        c.execute('DELETE FROM %s' % TYPED[key][0])
    else:
        c.execute('DELETE FROM records WHERE collection=?', (key,))


def read_key(c, key, storage):
    if storage == 'kv':
        return json.loads(c.execute('SELECT value FROM kv WHERE key=?', (key,)).fetchone()['value'])
    rows = _table_rows(c, key, storage)
    return [json.loads(r['data']) for r in sorted(rows, key=lambda r: r['pos'])]


def read_state(c):
    state, revs = {}, {}
    for r in c.execute('SELECT key,storage,rev FROM state_keys'):
        state[r['key']] = read_key(c, r['key'], r['storage'])
        revs[r['key']] = r['rev']
    return state, revs


# ---- record-level REST helpers (collections stored one row per record) ----
def collection_info(c, name):
    r = c.execute('SELECT storage FROM state_keys WHERE key=?', (name,)).fetchone()
    if not r or r['storage'] == 'kv':
        raise ApiError(404, "'%s' is not a record collection" % name)
    return r['storage'], (TYPED[name][1] if name in TYPED else 'id')


def mutate_collection(c, name, fn, role, actor):
    """Read a whole collection, apply fn(list)->list, write back through put_key (keeps one code path + audit)."""
    storage, idf = collection_info(c, name)
    items = read_key(c, name, storage)
    items = fn(items, idf)
    rev, _ = put_key(c, name, items, None, role, actor)
    return rev


def make_handler():
    ui_cache = {}

    class H(http.server.BaseHTTPRequestHandler):
        server_version = 'FormaAPI/1'

        def log_message(self, fmt, *a):
            if os.environ.get('FORMA_QUIET') != '1':
                sys.stderr.write('%s %s\n' % (self.log_date_time_string(), fmt % a))

        def _send(self, status, body, ctype='application/json; charset=utf-8', extra=None):
            if not isinstance(body, (bytes, bytearray)):
                body = json.dumps(body, ensure_ascii=False).encode('utf8')
            self.send_response(status)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(body)

        def _body(self):
            n = int(self.headers.get('Content-Length') or 0)
            if n > 20_000_000:
                raise ApiError(413, 'payload too large')
            raw = self.rfile.read(n) if n else b''
            try:
                return json.loads(raw.decode('utf8')) if raw else None
            except ValueError:
                raise ApiError(400, 'invalid JSON body')

        def _who(self):
            return self.headers.get('X-Forma-Role', ''), self.headers.get('X-Forma-Actor', '')

        def _auth_write(self):
            if WRITE_KEY and self.headers.get('X-Forma-Key') != WRITE_KEY:
                raise ApiError(401, 'write key required (X-Forma-Key)')

        def _route(self):
            u = urlparse(self.path)
            parts = [p for p in u.path.split('/') if p]
            q = parse_qs(u.query)
            m = self.command
            if not parts or parts == ['index.html']:
                if m not in ('GET', 'HEAD'):
                    raise ApiError(405, 'method not allowed')
                if 'ui' not in ui_cache or os.environ.get('FORMA_DEV'):
                    with open(UI_PATH, 'rb') as f:
                        ui_cache['ui'] = f.read()
                return self._send(200, ui_cache['ui'], 'text/html; charset=utf-8')
            if parts[0] != 'api':
                raise ApiError(404, 'not found')
            parts = parts[1:]
            role, actor = self._who()
            with write_or_read(m) as c:
                if parts == ['health'] and m == 'GET':
                    n = c.execute('SELECT COUNT(*) n FROM state_keys').fetchone()['n']
                    return self._send(200, {'ok': True, 'db': os.path.basename(DB_PATH), 'keys': n, 'time': now(),
                                            'write_protected': bool(WRITE_KEY), 'seeded_at': (c.execute("SELECT value FROM meta WHERE key='seeded_at'").fetchone() or [None])[0]})
                if parts == ['state'] and m == 'GET':
                    state, revs = read_state(c)
                    return self._send(200, {'state': state, 'revs': revs, 'view_keys': sorted(VIEW_KEYS)})
                if len(parts) == 2 and parts[0] == 'state' and m == 'PUT':
                    self._auth_write()
                    b = self._body() or {}
                    if 'value' not in b:
                        raise ApiError(400, 'body needs {value, base_rev}')
                    rev, changes = put_key(c, parts[1], b['value'], b.get('base_rev'), role, actor)
                    return self._send(200, {'key': parts[1], 'rev': rev, 'changed': changes})
                if len(parts) == 2 and parts[0] == 'state' and m == 'GET':
                    r = c.execute('SELECT storage,rev FROM state_keys WHERE key=?', (parts[1],)).fetchone()
                    if not r:
                        raise ApiError(404, 'no such key')
                    return self._send(200, {'key': parts[1], 'rev': r['rev'], 'value': read_key(c, parts[1], r['storage'])})
                if parts == ['audit'] and m == 'GET':
                    lim = min(int((q.get('limit') or ['100'])[0]), 1000)
                    sql, args = 'SELECT * FROM audit_log', []
                    conds = []
                    for f in ('collection', 'record_id', 'action', 'role'):
                        if q.get(f):
                            conds.append('%s=?' % f); args.append(q[f][0])
                    if conds:
                        sql += ' WHERE ' + ' AND '.join(conds)
                    rows = c.execute(sql + ' ORDER BY seq DESC LIMIT ?', args + [lim]).fetchall()
                    return self._send(200, {'entries': [dict(r) for r in rows]})
                if parts == ['export'] and m == 'GET':
                    state, revs = read_state(c)
                    return self._send(200, {'exported_at': now(), 'state': state, 'revs': revs},
                                      extra={'Content-Disposition': 'attachment; filename="forma-export.json"'})
                if parts == ['admin', 'reset'] and m == 'POST':
                    self._auth_write()
                    if not ALLOW_RESET:
                        raise ApiError(403, 'reset disabled on this server')
                    if self.headers.get('X-Confirm') != 'reset':
                        raise ApiError(400, 'send header X-Confirm: reset')
                    reset(c, actor or 'api')
                    return self._send(200, {'ok': True, 'reseeded_at': now()})
                if parts and parts[0] == 'c':   # record-level REST
                    return self._rest(c, m, parts[1:], q, role, actor)
            raise ApiError(404, 'not found')

        def _rest(self, c, m, parts, q, role, actor):
            if not parts:
                if m == 'GET':
                    return self._send(200, {'collections': [dict(key=r['key'], storage=r['storage'], rev=r['rev']) for r in
                                                           c.execute("SELECT key,storage,rev FROM state_keys WHERE storage!='kv' ORDER BY key")]})
                raise ApiError(405, 'method not allowed')
            name = parts[0]
            storage, idf = collection_info(c, name)
            if len(parts) == 1 and m == 'GET':
                items = read_key(c, name, storage)
                for k, v in q.items():          # simple equality filters: ?status=Open
                    if k in ('limit', 'offset'):
                        continue
                    items = [x for x in items if str(x.get(k)) == v[0]]
                off, lim = int((q.get('offset') or ['0'])[0]), int((q.get('limit') or ['1000'])[0])
                return self._send(200, {'collection': name, 'total': len(items), 'items': items[off:off + lim]})
            if len(parts) == 1 and m == 'POST':
                self._auth_write()
                item = self._body()
                if not isinstance(item, dict) or item.get(idf) in (None, ''):
                    raise ApiError(400, "record needs an '%s' field" % idf)

                def add(items, idf_):
                    if any(str(x[idf_]) == str(item[idf_]) for x in items):
                        raise ApiError(409, 'id already exists')
                    return [item] + items
                mutate_collection(c, name, add, role, actor)
                return self._send(201, item)
            if len(parts) == 2:
                rid = parts[1]

                def find(items, idf_):
                    for i, x in enumerate(items):
                        if str(x[idf_]) == rid:
                            return i
                    raise ApiError(404, 'no such record')
                items = read_key(c, name, storage)
                if m == 'GET':
                    return self._send(200, items[find(items, idf)])
                self._auth_write()
                if m in ('PUT', 'PATCH'):
                    body = self._body()
                    if not isinstance(body, dict):
                        raise ApiError(400, 'object body required')

                    def upd(items, idf_):
                        i = find(items, idf_)
                        new = body if m == 'PUT' else {**items[i], **body}
                        new[idf_] = items[i][idf_]
                        items[i] = new
                        return items
                    mutate_collection(c, name, upd, role, actor)
                    return self._send(200, find_item(c, name, rid))
                if m == 'DELETE':
                    def rm(items, idf_):
                        del items[find(items, idf_)]
                        return items
                    mutate_collection(c, name, rm, role, actor)
                    return self._send(200, {'deleted': rid})
            raise ApiError(405, 'method not allowed')

        def _handle(self):
            try:
                self._route()
            except ApiError as e:
                self._send(e.status, {'error': e.msg, **e.extra})
            except (BrokenPipeError, ConnectionResetError):
                pass
            except Exception as e:  # never leak a traceback to the browser
                sys.stderr.write('ERROR %r\n' % (e,))
                self._send(500, {'error': 'internal error'})

        do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = do_HEAD = _handle

    return H


def find_item(c, name, rid):
    storage, idf = collection_info(c, name)
    for x in read_key(c, name, storage):
        if str(x[idf]) == rid:
            return x


class write_or_read:
    """Writes are serialised with a lock and run in one transaction; reads just get a connection."""
    def __init__(self, method):
        self.write = method in ('POST', 'PUT', 'PATCH', 'DELETE')

    def __enter__(self):
        if self.write:
            _write_lock.acquire()
        self.c = connect()
        if self.write:
            self.c.execute('BEGIN IMMEDIATE')
        return self.c

    def __exit__(self, et, ev, tb):
        try:
            if et is None:
                self.c.commit()
            else:
                self.c.rollback()
        finally:
            self.c.close()
            if self.write:
                _write_lock.release()
        return False


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    init_db()
    host, port = os.environ.get('FORMA_HOST', '127.0.0.1'), int(os.environ.get('FORMA_PORT', '8765'))
    srv = Server((host, port), make_handler())
    print('Forma API + UI on http://%s:%d  (database: %s)' % (host, port, DB_PATH), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
