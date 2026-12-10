const fs = require('fs'); const f = 'v55/rig/performer55.ts'; let s = fs.readFileSync(f, 'utf8');
const lines = s.split('\n');
const a = lines.findIndex(l => l.startsWith('  const gw = ref ? 0 : smooth(spdAvg / .4), run = smooth((spdAvg - 1.4) / .5);'));
const b = lines.findIndex(l => l.startsWith('    if (sit > 0) hands[s] = lerpP(hands[s], s === \'L\' ? p(150, 352) : p(250, 352), sit * .8);'));
if (a < 0 || b < 0 || lines[b + 1] !== '  }') throw Error('anchors ' + a + ' ' + b);
const NEW = String.raw`  const fi = Math.max(0, Math.min(b.scene.frames, f));
  const gw = ref ? 0 : smooth(spdAvg / .4), run = ref ? 0 : b.runW[id][fi], tired = !ref && b.style[id][fi] === 'tired';
  const cyc = b.phase[id][fi] % 1;
  const sit = ref ? 0 : sitAmount(a, f);
  // V5.5 view: turn-capable artwork narrows the body by cos(heading) (a back view swaps the screen sides of L / R);
  // front-only artwork keeps the V5.4 face turn + torso squash.
  const turn = !!a.turn, th = ref ? 0 : b.view[id][fi], cw = turn ? Math.cos(th) : 1;
  const yaw = ref ? 0 : turn ? (Math.abs(th) > Math.PI / 2 ? 0 : Math.max(-.35, Math.min(.35, th))) : th;
  const bs = 1 - Math.abs(yaw) * .18;
  const VW = (q: P): P => turn ? p(200 + (q.x - 200) * cw, q.y) : q;
  const shoulder = (s: Hand) => VW(shoulderF(s)), restHand = (s: Hand) => VW(restHandF(s)), hip = (s: Hand) => VW(hipF(s));
  const HV = {chest: {L: VW(HOLD.chest.L), R: VW(HOLD.chest.R)}, side: {L: VW(HOLD.side.L), R: VW(HOLD.side.R)}, up: {L: VW(HOLD.up.L), R: VW(HOLD.up.R)}} as typeof HOLD;
  // knees / elbows bend toward the travel direction (turn artwork: toward where the body faces)
  const hg = ref ? 0 : b.heading[id][fi], fwdA = turn ? th : hg;
  const fwd3 = {x: Math.sin(fwdA), z: Math.cos(fwdA)};
  const k = 400 / (PLANE_W * a.scale);            // svg units per world metre

  // --- body offset (bob / breathing / sit drop / sway) and lean
  const breathe = ref ? 0 : Math.sin(t * 1.8 + seed) * .8 * (1 - gw);
  const bob = gw * Math.abs(Math.sin(cyc * Math.PI * 2)) * (4 + 4 * run + (tired ? 3 : 0));
  const hipSvgY = (TOP - seatYOf(a) / a.scale) * 250;
  const drop = sit * Math.max(0, hipSvgY - 365);
  let dy = -bob + breathe + drop + (tired ? 4 * gw : 0);

  // --- V5.5 feet: planted in WORLD x and z from heel strike to toe-off (stance = duty of the cycle), then swung to
  // the next plant with a lift; a run has a flight phase. Depth is drawn with the ground-slope projection DEPTH_Y.
  const duty = DUTY_WALK + (DUTY_RUN - DUTY_WALK) * run;
  const feetPlan = {} as Record<Hand, {w: [number, number]; lift: number; fwd: number}>;
  for (const s of ['L', 'R'] as Hand[]) {
    const off = s === 'R' ? .5 : 0;
    const pf = b.phase[id][fi] + off, n = Math.floor(pf), c = pf - n;
    const plant = (m: number) => plantWorld(b, id, m - off, s);
    let w: [number, number], lift = 0;
    if (ref) w = plantWorld(b, id, -1, s);
    else if (c < duty) w = plant(n);
    else {const q = (c - duty) / (1 - duty), p0 = plant(n), p1 = plant(n + 1), e = smooth(q); w = [p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e]; lift = Math.sin(Math.PI * q) * (22 + 18 * run - (tired ? 8 : 0));}
    // how far this foot is ahead of the body along the travel direction (-1 behind .. +1 ahead), drives the arms
    const d = b.dir[id][fi], strideNow = strideOf(spd, a.scale, b.style[id][fi]);
    const ahead = ((w[0] - root[0]) * d[0] + (w[1] - root[2]) * d[1]) / Math.max(.05, strideNow / 2);
    feetPlan[s] = {w, lift, fwd: Math.max(-1, Math.min(1, ahead))};
  }
  // 3D hip / foot (body-local svg units, z toward the camera) for the hip drop and the leg IK
  const lateral3 = (s: Hand, half: number) => {const side = s === 'L' ? 1 : -1, ang = turn ? th : (ref ? 0 : Math.max(-.65, Math.min(.65, th))); return {x: -Math.cos(ang) * half * side, z: Math.sin(ang) * half * side};};
  if (!ref) {
    let need = 0;
    for (const s of ['L', 'R'] as Hand[]) {
      const fx = 200 + (feetPlan[s].w[0] - root[0]) * k / a.height, fz = (feetPlan[s].w[1] - root[2]) * k / a.height;
      const hz = lateral3(s, 200 - REST.hipL.x).z;
      const hx = (fx - 200) / bs - (hip(s).x - 200), dz = fz - hz;
      const reachV = Math.sqrt(Math.max(0, (BONES.thigh + BONES.shin - .5) ** 2 - hx * hx - dz * dz));
      need = Math.max(need, (restFoot(s).y - feetPlan[s].lift * gw - hip(s).y) - reachV);
    }
    dy = Math.max(dy, need + .5); // a floor, not an addition: the walk bob must not lift the hips out of reach
  }
  // weight shift: the pelvis sways over the stance foot (visible in the front / three-quarter view only)
  let dx = ref ? 0 : noise2(seed + 3, t * .35) * 2.5 * (1 - gw) - gw * (1 - run) * 4 * Math.sin(cyc * Math.PI * 2) * (turn ? cw : 1);
  const leanDir = Math.sin(turn ? th : hg);
  let lean = gw * (run * 7 + (tired ? 5 : 0)) * (Math.abs(leanDir) > .2 ? Math.sign(leanDir) : 0) + (ref ? 0 : noise(seed + 9, t * .4) * .8);
  let headTilt = ref ? 0 : noise2(seed + 5, t * .5) * 1.6 + (tired ? 7 * gw : 0);
  let headYaw = 0;
  const gaze = ref ? p(0, 0) : p(Math.round(noise(seed + 11, t * .6) * 2) / 2 * .5, tired ? .5 * gw : 0);

  // --- base hands: rest + idle drift, or walk/run swing. V5.5: each arm swings OPPOSITE its own leg along the
  // travel direction (driven by where that foot actually is), drawn through the same depth projection as the legs.
  const hands: Record<Hand, P> = {L: restHand('L'), R: restHand('R')};
  const ampK = tired ? .45 : 1;
  for (const s of ['L', 'R'] as Hand[]) {
    const sh = shoulder(s);
    const idle = ref ? p(0, 0) : p(noise(seed + (s === 'L' ? 21 : 37), t * .45) * 3.5, noise(seed + (s === 'L' ? 23 : 39), t * .4) * 3);
    const legFwd = feetPlan[s].fwd;                         // own leg ahead (+) / behind (-)
    const amp = rad((20 + 6 * (hash(seed * 13 + (s === 'L' ? 1 : 2)) - .5)) * ampK);
    const alpha = -legFwd * amp;                             // arm forward when its own leg is behind
    const lat = lateral3(s, 200 - REST.handL.x);             // the arm hangs a little outward (rest hand x 99)
    const dirX = turn ? fwd3.x : Math.sin(hg), dirZ = turn ? fwd3.z : Math.cos(hg);
    const L = 115;                                           // rest hand drop below the shoulder
    const walk3 = {x: lat.x + Math.sin(alpha) * L * dirX, y: Math.cos(alpha) * L, z: lat.z + Math.sin(alpha) * L * dirZ};
    const runF = -legFwd * 26;                               // bent arms: forearm swings fore / aft
    const run3 = {x: lat.x * .3 + runF * dirX, y: 62 - 12 * Math.abs(legFwd), z: lat.z * .3 + runF * dirZ};
    const v3 = {x: walk3.x + (run3.x - walk3.x) * run, y: walk3.y + (run3.y - walk3.y) * run, z: walk3.z + (run3.z - walk3.z) * run};
    const shZ = lateral3(s, 200 - REST.shoulderL.x).z;
    const loco = p(sh.x + v3.x, sh.y + v3.y + (v3.z + shZ - shZ) * DEPTH_Y);
    hands[s] = add(lerpP(restHand(s), loco, gw), idle);
    if (sit > 0) hands[s] = lerpP(hands[s], VW(s === 'L' ? p(150, 352) : p(250, 352)), sit * .8);
  }`;
lines.splice(a, b - a + 1, ...NEW.split('\n'));
s = lines.join('\n');
// remove the now-duplicated fi / stride / cyc / yaw / sit lines that followed the original gw line (they are inside NEW)
fs.writeFileSync(f, s); console.log('ok', a, b);
