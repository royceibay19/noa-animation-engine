// The road story: a corner in the barangay that became safer without its traffic light.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  keywords: ['ligtas', 'traffic', 'light', 'banggaan', 'stop', 'sign', 'berde', 'karatula', 'gabi', 'lahat', 'rotonda', 'madisgrasya', 'panoorin', 'bumagal', 'tumingin', 'nagkatinginan', 'kumaunti', 'drachten', 'netherlands', 'aral', 'ikaw'],
  scenes: [
    {id: 'hook', opens: 'May kanto', grade: 'gold', mood: 'worried', cues: {ligtas: 'ligtas', barangay: 'barangay', banggaan: 'banggaan'}},
    {id: 'stop', opens: 'Naglagay si', grade: 'gold', mood: 'hopeful', cues: {sign: 'stop sign', pa: 'May banggaan'}},
    {id: 'light', opens: 'Naglagay siya', grade: 'gold', mood: 'happy', cues: {light: 'traffic light', nagmadali: 'nagmadali', berde: 'berde'}},
    {id: 'signs', opens: 'Dinagdagan', grade: 'gold', mood: 'worried', cues: {karatula: 'karatula', wala: 'Wala nang'}},
    {id: 'night', opens: 'Kaya isang', grade: 'night', mood: 'worried', hard: true, cues: {tinanggal: 'tinanggal', ilaw: 'Ilaw', karatula: 'Karatula', lahat: 'Lahat', rotonda: 'rotonda'}},
    {id: 'angry', opens: 'Kinaumagahan', grade: 'gold', mood: 'worried', hard: true, cues: {nena: 'Aling', gusto: 'Gusto', panoorin: 'Panoorin'}},
    {id: 'slow', opens: 'Walang ilaw', grade: 'gold', mood: 'happy', cues: {bumagal: 'bumagal', kanto: 'sa kanto', tumatawid: 'tumatawid', kumaunti: 'kumaunti'}},
    {id: 'why', opens: 'Alam mo kung', grade: 'day', mood: 'hopeful', cues: {berde: 'berde', akala: 'akala', hindi: 'hindi ka'}},
    {id: 'lesson', opens: 'Hango', grade: 'gold', mood: 'happy', cues: {drachten: 'Drachten', aral: 'aral', ikaw: 'Ikaw', tumingin: 'tumingin ka'}},
  ],
};
