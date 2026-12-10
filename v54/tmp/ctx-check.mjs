import {chooseLocation} from '../planner/context54.ts';
const norm = w => w.toLowerCase().replace(/['’]s(?=\W*$)/, '').replace(/[’']/g, '').replace(/[^a-z0-9₱]/g, '');
let prev = null;
for (const t of process.argv.slice(2).join(' ').split(/(?<=[.?!])\s+/)) {const c = chooseLocation(t.split(/\s+/).map(norm).filter(Boolean), prev); if (c.key) prev = c.key; console.log((c.key ?? '-').padEnd(28), t.slice(0, 70), '|', c.why.join('; ').slice(0, 140));}
