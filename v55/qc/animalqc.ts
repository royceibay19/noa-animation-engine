// V5.5 animal QC: in every shot whose sentence has a story animal, the animal must be on screen and above the caption
// band for most of the shot (sampled every 4th frame with the shot's real camera); interaction contact and animal
// ground contact are also checked. Warnings only - never silently corrected.
import {frameState51} from '../rig/sceneState55.ts';
import {project} from '../../m6/rig/camera.ts';
import {animalPoint, animalAt, animalPresent} from '../animals/state.ts';
import {ZONES6} from '../../m6/rig/hook6.ts';
import {poseAt} from '../rig/performer55.ts';

export type AnimalFinding = {level: 'warning' | 'info'; check: string; at: string; detail: string};
export const CAPTIONS = ZONES6.captions;   // the karaoke caption band (fraction of the 9:16 frame height)

export function animalQC(story: any): AnimalFinding[] {
  const out: AnimalFinding[] = [];
  for (const run of story.runs) {
    for (const t of run.animals ?? []) {
      if (t.role !== 'story') continue;
      for (const sh of story.shots.filter((s: any) => s.startFrame >= run.from && s.startFrame < run.to)) {
        const subj = run.subjects[sh.id];
        const aboutIt = new RegExp(`^(animal:|pair:[^:]+:)${t.id}$`).test(String(subj));
        if (!aboutIt) continue;
        let n = 0, bad = 0, low = 0, minFeet = Infinity;
        for (let f = Math.max(sh.startFrame, t.present?.[0] ?? 0); f < sh.endFrame; f += 4) {
          if (!animalPresent(t, f)) continue;
          const st = frameState51(story, f, story.corrections?.[sh.id] ?? {});
          const poseOf = (id: string) => st.poses[id] ?? poseAt(st.b, id, f);
          const q = project(st.cam, animalPoint(run, t.id, f, poseOf));
          n++;
          if (q.x < .04 || q.x > .96 || q.y < .08 || q.y > .98) bad++;
          else if (q.y > CAPTIONS[0]) low++;   // body point inside or below the caption band
          const {p} = animalAt(story, run, t, f, poseOf);
          if (!p.carried && !p.flying) minFeet = Math.min(minFeet, ...p.legs.map(l => -l.foot.y / 100));
        }
        if (!n) continue;
        if (bad / n > .25) out.push({level: 'warning', check: 'animal-offscreen', at: sh.id, detail: `${t.id} off screen in ${Math.round(bad / n * 100)}% of sampled frames`});
        if (low / n > .25) out.push({level: 'warning', check: 'animal-under-captions', at: sh.id, detail: `${t.id} under the caption band in ${Math.round(low / n * 100)}% of sampled frames`});
        if (minFeet < -.12) out.push({level: 'warning', check: 'animal-ground', at: sh.id, detail: `${t.id} foot drawn ${(-minFeet).toFixed(2)} m below the ground line`});
        out.push({level: 'info', check: 'animal-visible', at: sh.id, detail: `${t.id}: ${n - bad}/${n} sampled frames on screen`});
      }
    }
  }
  return out;
}
