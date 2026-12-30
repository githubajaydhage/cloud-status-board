import { PROVIDERS } from './providers.mjs';
import { check, history, summary } from './status.mjs';
const $ = id => document.getElementById(id), el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const LAMP = { ok: '', maintenance: 'info', minor: 'warn', major: 'bad', critical: 'bad', unknown: 'none' };
const known = new Set(PROVIDERS.map(p => p.id)), store = { get() { try { return localStorage.watch; } catch {} }, set(v) { try { localStorage.watch = v; } catch {} } };
const asked = new URLSearchParams(location.search).get('watch') ?? store.get();
let watch = new Set((asked || '').split(',').filter(i => known.has(i))), last = new Map(), notify = false, choosing = false;
if (!watch.size) watch = new Set(known);
const rows = new Map();

function build() {
  $('board').replaceChildren(...[...new Set(PROVIDERS.map(p => p.group))].map(group => {
    const s = el('section'), list = el('div', 'plate'); s.append(el('h2', '', group), list);
    for (const p of PROVIDERS.filter(x => x.group === group)) {
      const d = el('details', 'service'), top = el('summary'), box = el('input'), lamp = el('span', 'lamp none'), said = el('span', 'said', 'Asking'), strip = el('span', 'strip'), more = el('div', 'more');
      box.type = 'checkbox'; box.checked = watch.has(p.id); box.hidden = true; box.setAttribute('aria-label', p.name);
      box.addEventListener('change', () => { box.checked ? watch.add(p.id) : watch.delete(p.id); remember(); });
      strip.setAttribute('role', 'img'); top.append(box, lamp, el('b', '', p.name), said, strip); d.append(top, more); list.append(d);
      top.addEventListener('click', ev => { if (choosing) { ev.preventDefault(); if (ev.target !== box) box.click(); } });
      rows.set(p.id, { p, d, s, box, lamp, said, strip, more });
    }
    return s;
  }));
}
function remember() { const v = watch.size === known.size ? '' : [...watch].join(','); store.set(v); history_(v); }
function history_(v) { const u = new URL(location); v ? u.searchParams.set('watch', v) : u.searchParams.delete('watch'); window.history.replaceState(null, '', u); }
function show() {
  for (const { p, d, box, s } of rows.values()) { box.hidden = !choosing; d.hidden = !choosing && !watch.has(p.id); s.hidden = [...s.querySelectorAll('.service')].every(x => x.hidden); }
  $('board').classList.toggle('choosing', choosing); $('pick').textContent = choosing ? 'Done' : 'Choose services'; $('pick').setAttribute('aria-expanded', choosing);
}
function paint(id, r) {
  const { d, p, lamp, said, more } = rows.get(id);
  d.className = `service is-${r.level}`; lamp.className = `lamp ${LAMP[r.level]}`; said.textContent = r.text;
  more.replaceChildren(...r.incidents.slice(0, 4).map(i => { const a = el('article'); a.append(el('b', '', i.title), el('p', '', `Since ${new Date(i.start).toLocaleString()}`)); const words = i.last.replace(/[#*]/g, '').trim(); if (words) a.append(el('p', '', words.length > 320 ? words.slice(0, 317) + '...' : words)); return a; }));
  if (!r.incidents.length) more.append(el('p', '', r.affected.length ? `Affected: ${r.affected.slice(0, 8).join(', ')}` : 'Nothing is reported right now.'));
  const link = el('a', '', `Open the ${p.name} status page`); link.href = p.url; const line = el('p'); line.append(link); more.append(line);
  const before = last.get(id);
  if (notify && before && before.level !== r.level && r.level !== 'unknown' && before.level !== 'unknown') new Notification(`${p.name}: ${r.text}`);
  last.set(id, r);
}
async function refresh() {
  $('now').disabled = true;
  await Promise.all([...watch].map(async id => paint(id, await check(rows.get(id).p))));
  const results = [...watch].map(id => last.get(id)), text = summary(results), bad = results.filter(r => ['minor', 'major', 'critical'].includes(r.level)).length;
  $('headline').textContent = text; document.title = bad ? `${bad} with problems, cloud status board` : 'Cloud status board';
  $('when').textContent = `Checked at ${new Date().toLocaleTimeString()}`; $('now').disabled = false;
  if (location.hash === '#picture') { $('headline').textContent = `${known.size} services on one page`; $('when').textContent = ''; document.querySelectorAll('.lamp, .said').forEach(x => { x.style.visibility = 'hidden'; }); } // for the link preview: no status that is old tomorrow
}
async function strips() { // a few at a time, these files are bigger
  const todo = [...rows.values()].filter(r => watch.has(r.p.id) && !r.strip.childElementCount);
  await Promise.all([1, 2, 3, 4].map(async () => { for (let r; (r = todo.shift());) try {
    const days = await history(r.p), hit = days.filter(d => d.titles.length);
    r.strip.replaceChildren(...days.map(d => { const i = el('i', d.level); i.title = `${d.date}: ${d.titles.join('; ') || 'nothing reported'}`; return i; }));
    r.strip.setAttribute('aria-label', `Incidents on ${hit.length} of the last 30 days`);
  } catch { r.strip.setAttribute('aria-label', 'No history'); } }));
}
$('now').onclick = refresh;
$('pick').onclick = () => { choosing = !choosing; if (!choosing && !watch.size) { watch = new Set(known); rows.forEach(r => { r.box.checked = true; }); remember(); } show(); if (!choosing) { refresh(); strips(); } };
$('alert').onclick = async () => { if (!('Notification' in window)) return void ($('alert').textContent = 'This browser cannot notify you'); notify = await Notification.requestPermission() === 'granted'; $('alert').textContent = notify ? 'You will be told while this page is open' : 'Notifications are blocked in this browser'; };
build(); show(); await refresh(); strips();
setInterval(() => { if (!document.hidden || notify) refresh(); }, 60000);
