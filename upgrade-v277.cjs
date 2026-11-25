
const fs = require('fs');
const path = require('path');

// NOA ENGINE V2.7.7
// SAFE CHARACTER RIG UPGRADE

const files = {
  rig: 'src/characters/noa/Noa2D.tsx',
  hybrid: 'src/characters/noa/NoaHybrid.tsx'
};

function replaceOnce(source, pattern, replacement, label) {
  const matches = source.match(
    new RegExp(pattern.source, 'g')
  );

  if (!matches || matches.length !== 1) {
    throw new Error(
      'Cannot safely update: ' + label
    );
  }

  return source.replace(pattern, replacement);
}

try {

  let rig = fs.readFileSync(files.rig, 'utf8');

  let hybrid = fs.readFileSync(
    files.hybrid,
    'utf8'
  );

  if (
    rig.includes('handPose?:') ||
    hybrid.includes('handPose?:')
  ) {
    throw new Error(
      'Hand controls already exist. No files changed.'
    );
  }

  // ADD DYNAMIC HAND PROPERTY

  rig = replaceOnce(
    rig,
    /type Noa2DProps\s*=\s*\{/,
    `type Noa2DProps = {
  handPose?: {x: number; y: number};`,
    'Noa2D properties'
  );

  rig = replaceOnce(
    rig,
    /export function Noa2D\(\s*\{/,
    `export function Noa2D({
  handPose,`,
    'Noa2D function'
  );

  // REPLACE RIGHT HAND COORDINATES

  rig = replaceOnce(
    rig,
    /const rightHandX\s*=[\s\S]*?const rightHandY\s*=[\s\S]*?;/,
    `const rightHandX = handPose
    ? handPose.x
    : holding
      ? (prop === 'bag' ? 301 : 310)
      : surprised
        ? 345
        : speaking
          ? 341
          : 301;

  const rightHandY = handPose
    ? handPose.y + bob
    : holding
      ? (prop === 'bag' ? 365 : 285)
      : surprised
        ? 240
        : speaking
          ? 262
          : 365;`,
    'Right hand coordinates'
  );

  // DISABLE SWING DURING PRECISE HAND ACTIONS

  rig = replaceOnce(
    rig,
    /holding\s*&&\s*prop\s*!==\s*["']bag["']\s*\?\s*0\s*:\s*swing\s*\+\s*gesture/,
    `handPose || (holding && prop !== 'bag')
      ? 0
      : swing + gesture`,
    'Right arm rotation'
  );

  // CONNECT HYBRID CHARACTER

  hybrid = replaceOnce(
    hybrid,
    /type NoaHybridProps\s*=\s*\{/,
    `type NoaHybridProps = {
  handPose?: {x: number; y: number};`,
    'Hybrid properties'
  );

  hybrid = replaceOnce(
    hybrid,
    /export function NoaHybrid\(\s*\{/,
    `export function NoaHybrid({
  handPose,`,
    'Hybrid function'
  );

  hybrid = replaceOnce(
    hybrid,
    /<Noa2D\b/,
    '<Noa2D handPose={handPose}',
    'Hybrid SVG renderer'
  );

  hybrid = replaceOnce(
    hybrid,
    /characterId\s*,\s*prop\s*,?\s*\]/,
    'characterId, prop, handPose]',
    'SVG animation dependencies'
  );

  // BACKUP ORIGINAL FILES

  const backup = 'backup-v277-safe';

  fs.mkdirSync(backup, {
    recursive: true
  });

  for (const file of Object.values(files)) {

    const destination = path.join(
      backup,
      file
    );

    fs.mkdirSync(
      path.dirname(destination),
      {recursive: true}
    );

    if (!fs.existsSync(destination)) {
      fs.copyFileSync(file, destination);
    }

  }

  // INSTALL ONLY AFTER ALL CHECKS PASS

  fs.writeFileSync(files.rig, rig);
  fs.writeFileSync(files.hybrid, hybrid);

  console.log('');
  console.log('================================');
  console.log('NOA ENGINE V2.7.7 - STAGE 1');
  console.log('================================');
  console.log('Dynamic hand controls installed.');
  console.log('Hybrid renderer connected.');
  console.log('Original character preserved.');
  console.log('Backup created.');
  console.log('');
  console.log('Next: npx tsc --noEmit');

} catch (error) {

  console.error('');
  console.error('UPGRADE STOPPED');
  console.error(error.message);

  process.exitCode = 1;

}
