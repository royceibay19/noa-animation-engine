
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const files = {
  apartment:
    'src/world/locations/ApartmentWorld.tsx',

  scenario:
    'src/world/story/ScenarioDirector.ts',

  focus:
    'src/world/cinematics/camera/FocusSystem.ts',

  preview:
    'src/world/WorldPreview.tsx'
};

function replaceOnce(
  source,
  pattern,
  replacement,
  label
) {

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

const originals = {};
let installed = false;

try {

  const rig = fs.readFileSync(
    'src/characters/noa/Noa2D.tsx',
    'utf8'
  );

  const hybrid = fs.readFileSync(
    'src/characters/noa/NoaHybrid.tsx',
    'utf8'
  );

  if (
    !rig.includes('handPose?:') ||
    !hybrid.includes('handPose?:')
  ) {
    throw new Error(
      'Stage 1 must be installed first.'
    );
  }

  for (const key of Object.keys(files)) {
    originals[key] = fs.readFileSync(
      files[key],
      'utf8'
    );
  }

  let apartment = originals.apartment;
  let scenario = originals.scenario;
  let focus = originals.focus;
  let preview = originals.preview;

  if (
    preview.includes('getPhysicalInteraction')
  ) {
    throw new Error(
      'Stage 2 appears to be installed already.'
    );
  }

  // REMOVE STATIC SHOPPING BAG

  apartment = replaceOnce(
    apartment,
    /<SceneObject\s+type=["']shoppingBag["'][\s\S]*?\/>/,
    '',
    'Static shopping bag'
  );

  // SET INTERACTION LOCATIONS

  for (const action of [
    'approachPurchase',
    'presentPurchase'
  ]) {

    const pattern = new RegExp(
      "action:\\s*['\"]" +
      action +
      "['\"][\\s\\S]*?position:\\s*\\{[^}]*\\}"
    );

    scenario = replaceOnce(
      scenario,
      pattern,
      match => match.replace(
        /position:\s*\{[^}]*\}/,
        'position: {x:-2.5,y:0,z:1.5}'
      ),
      action
    );

  }

  // SHOW NOA AND BAG TOGETHER

  scenario = replaceOnce(
    scenario,
    /action:\s*['"]presentPurchase['"][\s\S]*?focus:\s*['"]shoppingBag['"]/,
    match => match
      .replace(
        /shot:\s*['"][^'"]+['"]/,
        "shot:'medium'"
      )
      .replace(
        /focus:\s*['"]shoppingBag['"]/,
        "focus:'noaAndBag'"
      ),
    'Interaction camera'
  );

  // UPDATE CAMERA FOCUS

  focus = replaceOnce(
    focus,
    /shoppingBag:\s*\{[^}]*\}/,
    'shoppingBag:{x:-2.0,y:.65,z:1.5}',
    'Shopping bag focus'
  );

  // CONNECT WORLD PREVIEW

  preview =
    "import {getPhysicalInteraction} from './interactions/PhysicalInteraction';\n" +
    "import {SceneObject} from '../environments/procedural/ObjectLibrary';\n" +
    preview;

  preview = replaceOnce(
    preview,
    /const path\s*=\s*getCharacterPath\(\s*frame\s*,\s*durationInFrames\s*\);/,
    match => match +
      '\nconst interaction = getPhysicalInteraction(frame,durationInFrames,path);\n',
    'Physical interaction timeline'
  );

  preview = replaceOnce(
    preview,
    /<ApartmentWorld\s+seed=\{2026\}\s*\/>\s*<\/group>/,
    match => match +
      '\n<SceneObject type="shoppingBag" position={interaction.bagPosition} rotation={interaction.bagRotation}/>\n',
    'Movable 3D shopping bag'
  );

  preview = replaceOnce(
    preview,
    /strength=\{1\}/,
    'strength={interaction.active ? 0 : 1}',
    'Character alignment'
  );

  preview = replaceOnce(
    preview,
    /<NoaHybrid\b/,
    '<NoaHybrid handPose={interaction.handPose}',
    'Dynamic hand connection'
  );

  preview = preview.replace(
    'NOA ENGINE V2.7.6',
    'NOA ENGINE V2.7.7'
  );

  

  const updated = {
    apartment,
    scenario,
    focus,
    preview
  };

  // BACK UP ALL FOUR FILES

  for (const key of Object.keys(files)) {

    const destination = path.join(
      'backup-v277-stage2',
      files[key]
    );

    fs.mkdirSync(
      path.dirname(destination),
      {recursive:true}
    );

    if (!fs.existsSync(destination)) {
      fs.writeFileSync(
        destination,
        originals[key]
      );
    }

  }

  // INSTALL

  installed = true;

  for (const key of Object.keys(files)) {
    fs.writeFileSync(
      files[key],
      updated[key]
    );
  }

  // AUTOMATIC TYPESCRIPT CHECK

  console.log('Checking TypeScript...');

  cp.execSync(
    'npx tsc --noEmit',
    {stdio:'inherit'}
  );

  console.log('');
  console.log('============================');
  console.log('NOA ENGINE V2.7.7 INSTALLED');
  console.log('============================');
  console.log('Physical interaction connected.');
  console.log('Movable shopping bag installed.');
  console.log('Camera focus updated.');
  console.log('TypeScript check passed.');
  console.log('Open WorldPreview.');

} catch (error) {

  if (installed) {

    for (const key of Object.keys(files)) {
      fs.writeFileSync(
        files[key],
        originals[key]
      );
    }

    console.log(
      'Previous files restored automatically.'
    );

  }

  console.error(
    'INSTALLATION STOPPED: ' + error.message
  );

  process.exitCode = 1;

}
