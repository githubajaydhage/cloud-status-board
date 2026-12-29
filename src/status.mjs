// Turns the different feeds into one shape. Pure functions first, so the tests need no network.
export const LEVELS = ['ok', 'maintenance', 'minor', 'major', 'critical', 'unknown'];
const RANK = { ok: 0, maintenance: 1, minor: 2, major: 3, critical: 4, unknown: -1 };
const FROM = { none: 'ok', maintenance: 'maintenance', minor: 'minor', major: 'major', critical: 'critical' };
export const worst = levels => levels.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'ok');

export function readStatuspage(json) {
  const incidents = (json.incidents || []).map(i => ({ title: i.name, level: FROM[i.impact] || 'minor', start: i.started_at || i.created_at, end: i.resolved_at || null, link: i.shortlink, last: i.incident_updates?.[0]?.body || '' }));
  return {
    level: FROM[json.status?.indicator] ?? 'unknown', text: json.status?.description || 'No answer',
    incidents, affected: (json.components || []).filter(c => !c.group && !['operational', 'under_maintenance'].includes(c.status)).map(c => c.name),
  };
}
const GCP = { high: 'major', medium: 'minor', low: 'minor' };
export function readGcp(json) {
  const all = json.map(i => ({ title: i.external_desc, level: GCP[i.severity] || 'minor', start: i.begin, end: i.end || null, link: `https://status.cloud.google.com/${i.uri}`, last: i.most_recent_update?.text || '', products: (i.affected_products || []).map(p => p.title) }));
  const open = all.filter(i => !i.end);
  return { level: worst(open.map(i => i.level)), text: open.length ? `${open.length} open ${open.length === 1 ? 'incident' : 'incidents'}` : 'No open incidents', incidents: open, affected: [...new Set(open.flatMap(i => i.products))], all };
}

// The worst thing that happened on each of the last `days` days (UTC), oldest first
export function byDay(incidents, days = 30, now = Date.now()) {
  const DAY = 864e5, first = Math.floor(now / DAY) - days + 1;
  return Array.from({ length: days }, (_, n) => {
    const from = (first + n) * DAY, to = from + DAY;
    const hits = incidents.filter(i => Date.parse(i.start) < to && (i.end ? Date.parse(i.end) : now) >= from);
    return { date: new Date(from).toISOString().slice(0, 10), level: worst(hits.map(i => i.level)), titles: hits.map(i => i.title) };
  });
}

const get = async (url, fetcher) => { const r = await fetcher(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
export async function check(p, fetcher = fetch) {
  try { return p.kind === 'gcp' ? readGcp(await get(p.api, fetcher)) : readStatuspage(await get(`${p.api}/summary.json`, fetcher)); }
  catch { return { level: 'unknown', text: 'Its status page did not answer', incidents: [], affected: [] }; }
}
export async function history(p, fetcher = fetch) {
  const all = p.kind === 'gcp' ? readGcp(await get(p.api, fetcher)).all : readStatuspage({ incidents: (await get(`${p.api}/incidents.json`, fetcher)).incidents }).incidents;
  return byDay(all);
}
export const summary = results => {
  const bad = results.filter(r => ['minor', 'major', 'critical'].includes(r.level)).length, silent = results.filter(r => r.level === 'unknown').length;
  return `${bad ? `${bad} of ${results.length} services ${bad === 1 ? 'reports' : 'report'} a problem` : `No problems at ${results.length - silent} services`}${silent ? `, ${silent === 1 ? 'one gives' : `${silent} give`} no answer` : ''}.`;
};
