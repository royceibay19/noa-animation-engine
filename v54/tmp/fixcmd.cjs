const fs = require('fs');
const s = fs.readFileSync('make-video-v54.cmd', 'latin1').split('\r\n');
const i = s.findIndex(l => l.startsWith('rem Outputs'));
s[i] = String.raw`rem Outputs: out\v54-^<story^>-^<lang^>-^<time^>\ with env-manifest.json. See v54\README-v54.md.`;
fs.writeFileSync('make-video-v54.cmd', s.join('\r\n'));
