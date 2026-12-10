import {FAMILIES, buildLayout} from '../env/families.ts';
import {Rand} from '../env/builder.ts';
for (const f of FAMILIES) {const set = new Set(); for (let s = 1; s <= 10; s++) set.add(JSON.stringify(buildLayout(f.key, s * 7919, {timeOfDay: 'day', weather: 'clear'}).prims)); console.log(f.key.padEnd(28), set.size, '/10 distinct');}
const r1 = new Rand(11 ^ 0x5a17), r2 = new Rand(12 ^ 0x5a17); console.log(r1.next(), r2.next());
