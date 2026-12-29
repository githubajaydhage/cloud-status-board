// npm run live: asks every status page once. Not part of the tests, because other people's outages should not fail this build.
import { PROVIDERS } from '../src/providers.mjs';
import { check } from '../src/status.mjs';
const all = await Promise.all(PROVIDERS.map(async p => [p.name, await check(p)]));
for (const [name, r] of all) console.log(`${r.level.padEnd(12)} ${name.padEnd(18)} ${r.text}`);
process.exit(all.filter(([, r]) => r.level === 'unknown').length > 4 ? 1 : 0);
