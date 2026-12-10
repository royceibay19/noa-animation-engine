// Compares a V5.5 production of a no-animal story with the V5.4 production of the same script and voice.
//   node v55/tools/regression.mjs <v54 run dir> <v55 run dir>  -> prints + writes <v55 run>/regression-vs-v54.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [A, B] = process.argv.slice(2);
const J = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const sha = (d, f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(d, f))).digest('hex');
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const a = J(A, 'story.json'), b = J(B, 'story.json'), ra = J(A, 'report.json'), rb = J(B, 'report.json');
const strip = actors => actors.map(({groundY, turn, ...x}) => x);
const out = {
  narrationBytesIdentical: sha(A, 'narration.wav') === sha(B, 'narration.wav'),
  planIdentical: eq(J(A, 'plan.json'), J(B, 'plan.json')),
  castIdentical: eq(ra.cast, rb.cast),
  shotsIdentical: eq(a.shots, b.shots),
  durationFrames: [a.durationInFrames, b.durationInFrames],
  actorsAndActionsIdentical: a.runs.every((r, i) => eq(strip(r.scene.actors), strip(b.runs[i].scene.actors))),
  propsIdenticalExceptFloorHeight: a.runs.every((r, i) => eq(r.scene.props.map(p => ({...p, rest: [p.rest[0], p.rest[2]]})), b.runs[i].scene.props.map(p => ({...p, rest: [p.rest[0], p.rest[2]]})))),
  animalsInV55: b.runs.reduce((n, r) => n + (r.animals?.length ?? 0), 0),
  actorsOnRaisedFloor: b.runs.flatMap(r => r.scene.actors.filter(x => x.groundY).map(x => `${r.key}:${x.id}+${x.groundY}`)),
  warningsV54: ra.qc.findings.filter(f => f.level !== 'info').map(f => `${f.level} ${f.at} ${f.check}`),
  warningsV55: rb.qc.findings.filter(f => f.level !== 'info').map(f => `${f.level} ${f.at} ${f.check}`),
  renderSecondsTotal: [ra.elapsedSeconds, rb.elapsedSeconds], perf: {v54: ra.perf, v55: rb.perf},
};
fs.writeFileSync(path.join(B, 'regression-vs-v54.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
