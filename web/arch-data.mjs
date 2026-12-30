// The parts, the steps and the setup that arch.mjs shows
export default {
 "lead": "There is no server. Your browser asks every status page itself, so nothing can go down together with the services it watches.",
 "parts": {
  "link": {
   "at": "1 1",
   "name": "Your choice",
   "what": "The services you picked are kept in the address of the page. Send the link to your team, and everybody sees the same board.",
   "code": {
    "file": "web/app.mjs",
    "line": 6,
    "lines": 1,
    "text": "const asked = new URLSearchParams(location.search).get('watch') ?? store.get();"
   },
   "try": "https://githubajaydhage.github.io/cloud-status-board/?watch=github,docker,gcp",
   "where": "with a link"
  },
  "list": {
   "at": "2 1",
   "name": "List of services",
   "what": "One line for each service: a name, a group and an address. Adding a service means adding a line.",
   "code": {
    "file": "src/providers.mjs",
    "line": 5,
    "lines": 4,
    "text": "page('digitalocean', 'DigitalOcean', 'status.digitalocean.com', 'Cloud'),\npage('cloudflare', 'Cloudflare', 'www.cloudflarestatus.com', 'Cloud'),\npage('vercel', 'Vercel', 'www.vercel-status.com', 'Cloud'),\npage('netlify', 'Netlify', 'www.netlifystatus.com', 'Cloud'),"
   }
  },
  "feeds": {
   "at": "4 1",
   "name": "Status pages",
   "what": "Most services use the same product for their status page, so one reader understands all of them.",
   "code": {
    "file": "src/status.mjs",
    "line": 7,
    "lines": 7,
    "text": "export function readStatuspage(json) {\n  const incidents = (json.incidents || []).map(i => ({ title: i.name, level: FROM[i.impact] || 'minor', start: i.started_at || i.created_at, end: i.resolved_at || nu …\n  return {\n    level: FROM[json.status?.indicator] ?? 'unknown', text: json.status?.description || 'No answer',\n    incidents, affected: (json.components || []).filter(c => !c.group && !['operational', 'under_maintenance'].includes(c.status)).map(c => c.name),\n  };\n}"
   },
   "try": "curl https://www.githubstatus.com/api/v2/summary.json",
   "where": "in your terminal"
  },
  "you": {
   "at": "1 2",
   "name": "You",
   "what": "Something is broken and you ask: is it us, or is it them?"
  },
  "page": {
   "at": "2 2",
   "name": "The page",
   "what": "Plain files, without a framework. It asks again every minute, but only while somebody looks at it or wants to be told.",
   "code": {
    "file": "web/app.mjs",
    "line": 60,
    "lines": 1,
    "text": "setInterval(() => { if (!document.hidden || notify) refresh(); }, 60000);"
   }
  },
  "reader": {
   "at": "3 2",
   "name": "Reader",
   "what": "Turns every feed into the same shape: a level, a sentence and a list of incidents. It is tested without a network.",
   "code": {
    "file": "src/status.mjs",
    "line": 32,
    "lines": 4,
    "text": "export async function check(p, fetcher = fetch) {\n  try { return p.kind === 'gcp' ? readGcp(await get(p.api, fetcher)) : readStatuspage(await get(`${p.api}/summary.json`, fetcher)); }\n  catch { return { level: 'unknown', text: 'Its status page did not answer', incidents: [], affected: [] }; }\n}"
   },
   "try": "npm test",
   "where": "in your terminal"
  },
  "google": {
   "at": "4 3",
   "name": "Google Cloud",
   "what": "Has a format of its own, with all incidents in one file. The reader takes the ones that are still open.",
   "code": {
    "file": "src/status.mjs",
    "line": 17,
    "lines": 2,
    "text": "const open = all.filter(i => !i.end);\nreturn { level: worst(open.map(i => i.level)), text: open.length ? `${open.length} open ${open.length === 1 ? 'incident' : 'incidents'}` : 'No open incidents', incid …"
   }
  },
  "bell": {
   "at": "1 3",
   "name": "Notification",
   "what": "When a status changes while the page is open, your browser tells you. A page that does not answer never counts as a change.",
   "code": {
    "file": "web/app.mjs",
    "line": 38,
    "lines": 1,
    "text": "if (notify && before && before.level !== r.level && r.level !== 'unknown' && before.level !== 'unknown') new Notification(`${p.name}: ${r.text}`);"
   }
  },
  "history": {
   "at": "3 3",
   "name": "Last 30 days",
   "what": "The worst thing that happened on each day becomes one small bar. These files are bigger, so only four are read at a time.",
   "code": {
    "file": "src/status.mjs",
    "line": 22,
    "lines": 8,
    "text": "export function byDay(incidents, days = 30, now = Date.now()) {\n  const DAY = 864e5, first = Math.floor(now / DAY) - days + 1;\n  return Array.from({ length: days }, (_, n) => {\n    const from = (first + n) * DAY, to = from + DAY;\n    const hits = incidents.filter(i => Date.parse(i.start) < to && (i.end ? Date.parse(i.end) : now) >= from);\n    return { date: new Date(from).toISOString().slice(0, 10), level: worst(hits.map(i => i.level)), titles: hits.map(i => i.title) };\n  });\n}"
   }
  }
 },
 "links": [
  "link page",
  "list page",
  "you page",
  "page reader",
  "reader feeds",
  "reader google",
  "page bell",
  "reader history"
 ],
 "flows": [
  {
   "name": "Follow a check",
   "steps": [
    {
     "path": "you page",
     "say": "You open the page. It looks in the address which services you want to see."
    },
    {
     "path": "page reader feeds",
     "say": "It asks all of them at the same time, directly from your browser.",
     "code": {
      "file": "web/app.mjs",
      "line": 43,
      "lines": 1,
      "text": "await Promise.all([...watch].map(async id => paint(id, await check(rows.get(id).p))));"
     }
    },
    {
     "path": "feeds reader",
     "say": "Each answer becomes the same shape. No answer within 12 seconds is shown as silent, never as healthy.",
     "code": {
      "file": "src/status.mjs",
      "line": 31,
      "lines": 1,
      "text": "const get = async (url, fetcher) => { const r = await fetcher(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r. …"
     }
    },
    {
     "path": "reader page",
     "say": "The headline counts what reports a problem, and says how many did not answer.",
     "code": {
      "file": "src/status.mjs",
      "line": 40,
      "lines": 4,
      "text": "export const summary = results => {\n  const bad = results.filter(r => ['minor', 'major', 'critical'].includes(r.level)).length, silent = results.filter(r => r.level === 'unknown').length;\n  return `${bad ? `${bad} of ${results.length} services ${bad === 1 ? 'reports' : 'report'} a problem` : `No problems at ${results.length - silent} services`}${silen …\n};"
     }
    },
    {
     "path": "reader history",
     "say": "Then the strips fill in, so you see whether this service often has trouble."
    },
    {
     "path": "page bell you",
     "say": "A minute later it all happens again. If something changed, you get a message."
    }
   ]
  }
 ],
 "setup": [
  {
   "has": "you list reader page",
   "say": "Get the code. Node is all you need.",
   "run": "git clone https://github.com/githubajaydhage/cloud-status-board\ncd cloud-status-board"
  },
  {
   "has": "feeds google history",
   "say": "Run the tests, then ask every real status page once, in the terminal.",
   "run": "npm test\nnpm run live"
  },
  {
   "has": "link bell",
   "say": "Build the page and open it.",
   "run": "npm run build\npython3 -m http.server -d dist 8000"
  },
  {
   "has": "list",
   "say": "Add your own service: one more line in `src/providers.mjs`. It works for every page that has `/api/v2/summary.json`.",
   "code": {
    "file": "src/providers.mjs",
    "line": 2,
    "lines": 1,
    "text": "const page = (id, name, host, group) => ({ id, name, group, url: `https://${host}`, api: `https://${host}/api/v2` });"
   }
  },
  {
   "has": "page",
   "say": "Push it to GitHub. The workflow tests it and publishes it, but only when the tests pass.",
   "code": {
    "file": ".github/workflows/ci.yml",
    "line": 24,
    "lines": 3,
    "text": "- uses: actions/upload-pages-artifact@v4\n  with:\n    path: dist"
   }
  }
 ],
 "real": [
  "AWS and Azure are missing, because they offer no feed that a web page may read. Open their pages directly.",
  "Status pages are written by people and often lag behind. For your own path to a service, add a check of your own."
 ],
 "repo": "cloud-status-board",
 "commit": "76458deae63e"
};
