// node v56/tools/diag-qc.mjs <story id>   (after diag-narrate.mjs): narrator QC of v56/tmp/diag-<id>.json
import fs from 'node:fs';
import {narratorQC} from '../narrator/qc56.ts';
const d = JSON.parse(fs.readFileSync(`v56/tmp/diag-${process.argv[2]}.json`, 'utf8')), t = Date.now();
const q = narratorQC(d.story, d.hook);
console.log(`narrator QC ${((Date.now() - t) / 1000).toFixed(1)} s`, JSON.stringify(q.coverage), JSON.stringify(q.lipSync));
for (const x of q.findings) console.log(`[${x.level}] ${x.check} ${x.at}: ${x.detail}`);
