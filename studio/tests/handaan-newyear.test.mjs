// The words on Lola's phone are the approved ones, letter for letter, and the message comes from "Anak".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
test('the phone shows the message and the reply of the approved script', () => {
  const script = read('../videos/handaan/script-approved-v1.md'), phone = read('../parts/props/newyear.tsx');
  const [, message, reply] = phone.match(/MESSAGE = '([^']+)', REPLY = '([^']+)'/);
  assert.ok(script.includes(`"${message}"`)); assert.ok(script.includes(`"${reply}"`));
  assert.ok(phone.includes("fillText('Anak'"));
});
