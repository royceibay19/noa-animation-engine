
const fs = require('fs');
const cp = require('child_process');

const file = 'src/world/WorldPreview.tsx';

const original = fs.readFileSync(
  file,
  'utf8'
);

let updated = original;
let installed = false;

try {

  if (original.includes('<SupportingCast')) {
    throw new Error(
      'Supporting cast already installed.'
    );
  }

  const matches =
    original.match(/<\/ThreeCanvas>/g);

  if (!matches || matches.length !== 1) {
    throw new Error(
      'Cannot safely locate ThreeCanvas.'
    );
  }

  updated =
    "import { SupportingCast } from './story/SupportingCast';\n"
    + updated;

  updated = updated.replace(
    '</ThreeCanvas>',
    `
    <SupportingCast
      frame={frame}
      fps={fps}
      duration={durationInFrames}
      cameraPosition={{
        x: settings.x,
        y: settings.y,
        z: settings.z
      }}
    />

    </ThreeCanvas>
    `
  );

  updated = updated.replace(
    /NOA ENGINE V2\.7\.[67]/,
    'NOA ENGINE V2.7.8'
  );

  fs.copyFileSync(
    file,
    file + '.v277.bak'
  );

  installed = true;

  fs.writeFileSync(
    file,
    updated
  );

  console.log('Checking TypeScript...');

  cp.execSync(
    'npx tsc --noEmit',
    {stdio: 'inherit'}
  );

  console.log('');
  console.log('==============================');
  console.log('NOA ENGINE V2.7.8 - STAGE 1');
  console.log('==============================');
  console.log('Supporting Character Director ready.');
  console.log('Independent character movement ready.');
  console.log('Supporting cast connected.');
  console.log('TypeScript check passed.');

} catch (error) {

  if (installed) {

    fs.writeFileSync(
      file,
      original
    );

    console.log(
      'Previous WorldPreview restored.'
    );

  }

  console.error(error.message);
  process.exitCode = 1;

}
