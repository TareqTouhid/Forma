"""API tests. Run: python3 -m unittest discover -s tests -v"""
import json, os, sys, tempfile, threading, unittest, urllib.request, urllib.error, sqlite3

TMP = tempfile.mkdtemp()
os.environ['FORMA_DB'] = os.path.join(TMP, 't.db')
os.environ['FORMA_QUIET'] = '1'
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'server'))
import forma_server as fs  # noqa: E402


def call(base, method, path, body=None, headers=None):
    req = urllib.request.Request(base + path, method=method, data=None if body is None else json.dumps(body).encode(),
                                 headers={'Content-Type': 'application/json', **(headers or {})})
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b'null')


class Api(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        fs.init_db()
        cls.srv = fs.Server(('127.0.0.1', 0), fs.make_handler())
        cls.base = 'http://127.0.0.1:%d/api' % cls.srv.server_address[1]
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def setUp(self):
        c = fs.connect(); fs.reset(c, 'test'); c.close()

    def test_seeded_and_round_trips_full_state(self):
        st, j = call(self.base, 'GET', '/state')
        seed = json.load(open(fs.SEED_PATH, encoding='utf8'))
        self.assertEqual(st, 200)
        self.assertEqual(j['state'], seed)           # byte-for-byte semantic round trip incl. order
        self.assertEqual(len(j['state']['rfqs']), 17)
        self.assertNotIn('role', j['state'])          # view prefs are not stored

    def test_core_tables_are_real_tables(self):
        c = sqlite3.connect(fs.DB_PATH)
        self.assertEqual(c.execute('select count(*) from rfqs').fetchone()[0], 17)
        self.assertEqual(c.execute('select count(*) from offers').fetchone()[0], 33)
        self.assertEqual(c.execute('select count(*) from purchase_orders').fetchone()[0], 7)
        self.assertGreater(c.execute("select count(*) from offers where rfq='RFQ-0042'").fetchone()[0], 0)

    def test_put_key_updates_only_changed_rows_and_audits(self):
        _, j = call(self.base, 'GET', '/state/rfqs')
        rfqs, rev = j['value'], j['rev']
        rfqs[0]['status'] = 'Closed'
        st, r = call(self.base, 'PUT', '/state/rfqs', {'value': rfqs, 'base_rev': rev}, {'X-Forma-Role': 'Buyer workspace'})
        self.assertEqual((st, r['changed'], r['rev']), (200, 1, rev + 1))
        _, a = call(self.base, 'GET', '/audit?collection=rfqs&action=update')
        self.assertEqual(a['entries'][0]['record_id'], rfqs[0]['id'])
        self.assertEqual(a['entries'][0]['role'], 'Buyer workspace')
        self.assertIn('Closed', a['entries'][0]['after'])
        self.assertNotIn('"Closed"', a['entries'][0]['before'])

    def test_noop_write_does_not_bump_revision(self):
        _, j = call(self.base, 'GET', '/state/offers')
        st, r = call(self.base, 'PUT', '/state/offers', {'value': j['value'], 'base_rev': j['rev']})
        self.assertEqual((st, r['changed'], r['rev']), (200, 0, j['rev']))

    def test_conflict_returns_409(self):
        _, j = call(self.base, 'GET', '/state/orders')
        v = j['value']; v[0]['status'] = 'Cancelled'
        self.assertEqual(call(self.base, 'PUT', '/state/orders', {'value': v, 'base_rev': j['rev']})[0], 200)
        st, e = call(self.base, 'PUT', '/state/orders', {'value': v, 'base_rev': j['rev']})  # stale
        self.assertEqual(st, 409); self.assertEqual(e['server_rev'], j['rev'] + 1)

    def test_rest_crud_on_a_record(self):
        rfq = {'id': 'RFQ-9001', 'title': 'API test RFQ', 'category': 'IT & electronics', 'city': 'Riyadh', 'status': 'Open', 'items': []}
        self.assertEqual(call(self.base, 'POST', '/c/rfqs', rfq)[0], 201)
        self.assertEqual(call(self.base, 'POST', '/c/rfqs', rfq)[0], 409)           # duplicate id
        st, g = call(self.base, 'GET', '/c/rfqs/RFQ-9001'); self.assertEqual(g['title'], 'API test RFQ')
        st, p = call(self.base, 'PATCH', '/c/rfqs/RFQ-9001', {'status': 'Closed'}); self.assertEqual(p['status'], 'Closed')
        self.assertEqual(p['title'], 'API test RFQ')                                   # PATCH merges
        _, lst = call(self.base, 'GET', '/c/rfqs?status=Closed'); self.assertIn('RFQ-9001', [x['id'] for x in lst['items']])
        self.assertEqual(call(self.base, 'DELETE', '/c/rfqs/RFQ-9001')[0], 200)
        self.assertEqual(call(self.base, 'GET', '/c/rfqs/RFQ-9001')[0], 404)
        acts = [e['action'] for e in call(self.base, 'GET', '/audit?collection=rfqs&record_id=RFQ-9001')[1]['entries']]
        self.assertEqual(acts, ['delete', 'update', 'create'])

    def test_view_keys_rejected_and_bad_input(self):
        self.assertEqual(call(self.base, 'PUT', '/state/role', {'value': 'admin'})[0], 400)
        self.assertEqual(call(self.base, 'PUT', '/state/rfqs', {})[0], 400)
        self.assertEqual(call(self.base, 'GET', '/c/profile')[0], 404)                  # kv key, not a collection

    def test_reset_needs_confirmation_and_restores_seed(self):
        _, j = call(self.base, 'GET', '/state/rfqs'); v = j['value'][:3]
        call(self.base, 'PUT', '/state/rfqs', {'value': v})
        self.assertEqual(call(self.base, 'POST', '/admin/reset')[0], 400)
        self.assertEqual(call(self.base, 'POST', '/admin/reset', None, {'X-Confirm': 'reset'})[0], 200)
        self.assertEqual(len(call(self.base, 'GET', '/state/rfqs')[1]['value']), 17)

    def test_write_key_protects_writes(self):
        old = fs.WRITE_KEY; fs.WRITE_KEY = 'k'
        try:
            _, j = call(self.base, 'GET', '/state/rfqs')
            self.assertEqual(call(self.base, 'PUT', '/state/rfqs', {'value': j['value']})[0], 401)
            self.assertEqual(call(self.base, 'PUT', '/state/rfqs', {'value': j['value']}, {'X-Forma-Key': 'k'})[0], 200)
            self.assertEqual(call(self.base, 'GET', '/health')[0], 200)               # reads stay open
        finally:
            fs.WRITE_KEY = old

    def test_shape_change_between_storages(self):
        call(self.base, 'PUT', '/state/saved', {'value': {'a': 1}})                    # was array -> now kv
        self.assertEqual(call(self.base, 'GET', '/state/saved')[1]['value'], {'a': 1})
        call(self.base, 'PUT', '/state/saved', {'value': [{'id': 'x', 'n': 1}]})       # kv -> records
        self.assertEqual(call(self.base, 'GET', '/state/saved')[1]['value'], [{'id': 'x', 'n': 1}])


if __name__ == '__main__':
    unittest.main()
