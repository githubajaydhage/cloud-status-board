import test from 'node:test';
import assert from 'node:assert/strict';
import { byDay, check, readGcp, readStatuspage, summary, worst } from '../src/status.mjs';
import { PROVIDERS } from '../src/providers.mjs';

test('reads the Statuspage format', () => {
  const r = readStatuspage({ status: { indicator: 'major', description: 'Partial outage' }, components: [{ name: 'API', status: 'partial_outage' }, { name: 'All', group: true, status: 'partial_outage' }, { name: 'Web', status: 'operational' }],
    incidents: [{ name: 'Slow API', impact: 'major', created_at: '2026-12-01T10:00:00Z', shortlink: 'x', incident_updates: [{ body: 'We are looking' }] }] });
  assert.equal(r.level, 'major'); assert.deepEqual(r.affected, ['API']); assert.equal(r.incidents[0].last, 'We are looking');
});
test('reads the Google Cloud format and ignores what is over', () => {
  const r = readGcp([{ external_desc: 'GKE', severity: 'high', begin: '2026-12-01T00:00:00Z', uri: 'i/1', affected_products: [{ title: 'GKE' }] }, { external_desc: 'Old', severity: 'high', begin: '2026-11-01T00:00:00Z', end: '2026-11-01T02:00:00Z', uri: 'i/2' }]);
  assert.equal(r.level, 'major'); assert.equal(r.incidents.length, 1); assert.deepEqual(r.affected, ['GKE']); assert.equal(r.all.length, 2);
  assert.equal(readGcp([]).level, 'ok');
});
test('puts incidents on every day they lasted', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  const d = byDay([{ title: 'A', level: 'minor', start: '2026-12-07T23:00:00Z', end: '2026-12-09T01:00:00Z' }, { title: 'B', level: 'major', start: '2026-12-09T05:00:00Z', end: null }], 5, now);
  assert.deepEqual(d.map(x => x.level), ['ok', 'minor', 'minor', 'major', 'major']);
  assert.deepEqual(d[3].titles, ['A', 'B']); assert.equal(d[4].date, '2026-12-10');
});
test('a silent status page is not reported as healthy', async () => {
  for (const f of [async () => { throw new Error('offline'); }, async () => ({ ok: false, status: 503 }), async () => ({ ok: true, json: async () => ({}) })])
    assert.equal((await check(PROVIDERS[5], f)).level, 'unknown');
  assert.equal(summary([{ level: 'ok' }, { level: 'unknown' }, { level: 'minor' }]), '1 of 3 services reports a problem, one gives no answer.');
  assert.equal(summary([{ level: 'ok' }, { level: 'maintenance' }]), 'No problems at 2 services.');
});
test('the worst level wins', () => { assert.equal(worst(['minor', 'critical', 'ok']), 'critical'); assert.equal(worst([]), 'ok'); });
test('every service is listed once, over https', () => {
  assert.equal(new Set(PROVIDERS.map(p => p.id)).size, PROVIDERS.length);
  for (const p of PROVIDERS) assert.ok(p.url.startsWith('https://') && p.api.startsWith('https://') && p.group);
});
