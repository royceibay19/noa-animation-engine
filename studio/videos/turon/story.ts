// The turon story: its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  keywords: ['turon', 'turrón', 'turron', 'espanyol', 'ibang-iba', 'aling', 'nena', 'hinog', 'saging', 'saba', 'brown', 'sugar', 'langka', 'lumpia', 'wrapper', 'matamis', 'ipiprito', 'malutong', 'ginto', 'karamel', 'asukal', 'ingat', 'mainit', 'almendras', 'tsino', 'batangas', 'cavite', 'quezon', 'sagimis', 'malabon', 'monggo', 'valencia', 'merienda', 'kanto', 'palengke', 'paaralan', 'sino', 'walang', 'nakakaalam', 'wala', 'i-comment'],
  scenes: [
    {id: 'hook', opens: 'Alam', grade: 'sunny', mood: 'happy', flash: ['spanish', '#fff'],
      cues: {spanish: 'Espanyol', ibang: 'ibang-iba', paano: 'Paano'}},
    {id: 'meet', opens: 'Tara', grade: 'sunny', mood: 'happy',
      cues: {nena: 'Aling'}},
    {id: 'slice', opens: 'Una', grade: 'day', mood: 'happy',
      cues: {una: 'Una', hinog: 'hinog', hiwa: 'hihiwain'}},
    {id: 'sugar', opens: 'Pangalawa', grade: 'day', mood: 'happy',
      cues: {sugar: 'brown sugar', langka: 'langka'}},
    {id: 'wrap', opens: 'Pangatlo', grade: 'day', mood: 'happy',
      cues: {balot: 'ibabalot', parang: 'Parang', matamis: 'matamis'}},
    {id: 'fry', opens: 'Pang-apat', grade: 'evening', mood: 'happy', flash: ['ingat', '#ff6a0a'],
      cues: {prito: 'ipiprito', malutong: 'malutong', ginto: 'ginto', karamel: 'karamel', ingat: 'Ingat'}},
    {id: 'name', opens: 'Eh saan', grade: 'evening', mood: 'hopeful',
      cues: {turron: 'turrón', almendras: 'almendras', hiniram: 'Pangalan lang', saging: 'saging'}},
    {id: 'lumpia', opens: 'Ang pagbabalot', grade: 'evening', mood: 'hopeful',
      cues: {lumpia: 'lumpia', tsino: 'Tsino'}},
    {id: 'names', opens: 'May iba', grade: 'sunny', mood: 'happy',
      cues: {batangas: 'Batangas', sagimis: 'sagimis', malabon: 'Malabon', monggo: 'monggo', valencia: 'valencia'}},
    {id: 'today', opens: 'Ngayon', grade: 'sunny', mood: 'happy',
      cues: {merienda: 'merienda', kanto: 'kanto', palengke: 'palengke', paaralan: 'tapat'}},
    {id: 'mystery', opens: 'Pero sino', grade: 'night', mood: 'worried', hard: true, flash: ['walang', '#fff'],
      cues: {sino: 'sino', walang: 'Walang'}},
    {id: 'ask', opens: 'Ikaw', grade: 'evening', mood: 'happy',
      cues: {langka: 'langka', wala: 'wala', comment: 'I-comment'}},
  ],
};
