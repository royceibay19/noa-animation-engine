import {buildLayout, FAMILIES} from '../../v54/env/families.ts';
import {groundAt} from '../rig/ground55.ts';
for (const f of FAMILIES) {const L: any = buildLayout(f.key, 5401, {timeOfDay: 'day', weather: 'clear'}); const m: any = f.def.marks; console.log(f.key.padEnd(30), ['left', 'center', 'right', 'background'].map(k => `${k} ${groundAt(L, m[k].pos[0], m[k].pos[2])}`).join(' | '));}
