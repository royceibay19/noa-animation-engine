import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register4e} from '../../env/envdefs4e.ts';
import {layoutFor} from '../../../v54/env/layoutCache.ts';
import {logoFor, LOGOS} from '../logos.ts';

register4e();

const EXPECT = {'SARI-SARI': 'store', 'KARINDERYA': 'food', 'VULCANIZING': 'tire', 'E-LOAD DITO': 'phone', 'CUBAO – QUIAPO': 'jeep',
  'FISHBALL • KWEK-KWEK': 'fishball', 'MALIGAYANG PIYESTA!': 'fiesta', 'SARI-SARI STORE': 'store', 'VOTE WISELY': 'vote',
  'PUBLIC SERVICE OFFICE': 'office', 'NOW SERVING 07': 'ticket'};

test('each kind of establishment has its own logo', () => {
  for (const [text, logo] of Object.entries(EXPECT)) assert.equal(logoFor(text), logo, text);
  const kinds = new Set(Object.values(EXPECT));
  assert.equal(new Set([...kinds].map(k => JSON.stringify(LOGOS[k]))).size, kinds.size);
});

test('every sign on the new street has a logo', () => {
  const src = fs.readFileSync(new URL('../PhStreet.tsx', import.meta.url), 'utf8');
  const texts = [...src.matchAll(/(?:text="|name: ')([^"']+)["']/g)].map(m => m[1]);
  assert.ok(texts.length >= 7, texts.join());
  for (const t of texts) assert.ok(logoFor(t), t);
});

test('every sign in the other places has a logo', () => {
  let n = 0;
  for (const key of ['flood_control_site/default@4e', 'family_kitchen/table@4e', 'sari_sari_store/default@4e', 'barangay_street/doorstep@4e', 'gov_office/office_floor', 'mind_space/stage@4e'])
    for (const s of layoutFor(key, 11, {timeOfDay: 'day', weather: 'clear'}).signs ?? []) {n++; assert.ok(logoFor(s.lines.join(' ')), s.lines.join(' '));}
  assert.ok(n >= 6, String(n));
});
