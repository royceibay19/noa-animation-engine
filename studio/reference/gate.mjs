// The production approval gate. A video folder that came from a reference has reference.json; it can only be rendered
// while the exact blueprint it was made from is approved. Folders without reference.json are not affected.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const PHRASE = 'APPROVED — PROCEED TO PRODUCTION';

export const referencesDir = () => process.env.NOA_REFERENCES
  || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'references');

export const hashOf = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// accepts a plain hyphen for the long dash; nothing else
export const isApprovalPhrase = text => String(text ?? '').trim().replace(/\s*[—–-]+\s*/, ' — ') === PHRASE;

export const readState = dir => JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
export const blueprintFile = (dir, version) => path.join(dir, `blueprint.v${version}.json`);

/** throws unless the latest blueprint of this project is the approved one, unchanged */
export function assertApproved(project) {
  const dir = path.join(referencesDir(), project);
  if (!fs.existsSync(path.join(dir, 'state.json'))) throw Error(`reference project "${project}" is missing, so there is no approval to check`);
  const {version, approval} = readState(dir);
  const need = `Show the blueprint and wait for the user to say: ${PHRASE}`;
  if (!approval) throw Error(`production of "${project}" is not approved. ${need}`);
  if (approval.version !== version) throw Error(`the blueprint of "${project}" changed after approval (approved v${approval.version}, now v${version}). ${need}`);
  if (hashOf(blueprintFile(dir, version)) !== approval.sha256) throw Error(`blueprint v${version} of "${project}" was edited after approval. ${need}`);
}

/** called for every video folder before anything is drawn */
export function checkVideoFolder(videoDir) {
  const marker = path.join(videoDir, 'reference.json');
  if (!fs.existsSync(marker)) return;
  assertApproved(JSON.parse(fs.readFileSync(marker, 'utf8')).project);
}
