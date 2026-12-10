import {envelope, findLag} from '../render7.mjs';
const pairs = [['out/m6-1795720854955/vote-selling/vote-selling-m6.mp4', 'm5/public/narration/vote-selling.wav', 36], ['out/m6-1795720854955/flood-story/flood-story-m6.mp4', 'm5/public/narration/flood-story.wav', 36], ['out/m5-1795717759877/vote-selling/vote-selling-m4.mp4', 'm5/public/narration/vote-selling.wav', 0]];
for (const [v, n, off] of pairs) {const r = findLag(envelope(v), envelope(n), Math.round(off / 30 * 100), 30, 800); console.log(v.split('/').pop(), 'planned', off / 30 * 1000, 'found', r.lag * 10, 'ms r', r.r.toFixed(3));}
