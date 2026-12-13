// The adobo story: its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  keywords: ['adobo', 'pinoy', 'espanyol', 'adobar', 'timplahan', 'ibabad', 'hindi!', 'suka', 'ninuno', 'ref', '1613', 'naturales', 'katutubo', 'walang', 'nakakaalam', 'toyo', 'i-comment', 'puti', 'bicol', 'gata', 'halo-halo', 'i-follow'],
  scenes: [
    {id: 'hook', opens: 'Hindi', grade: 'sunny', mood: 'happy', cues: {}},
    {id: 'name', opens: 'Oo', grade: 'evening', mood: 'happy', flash: ['adobar', '#fff'],
      cues: {adobar: 'adobar', timpla: 'timplahan', eh: 'Eh sa', kanila: 'kanila'}},
    {id: 'before', opens: 'Hindi Bago', grade: 'gold', mood: 'hopeful',
      cues: {bago: 'Bago', luto: 'nagluluto', suka: 'suka'}},
    {id: 'vinegar', opens: 'Nakakatulong', grade: 'gold', mood: 'happy',
      cues: {masira: 'masira', ref: 'ref', nang: 'Nang', tinawag: 'tinawag', adobo: 'adobo'}},
    {id: 'book', opens: 'Noong', grade: 'evening', mood: 'hopeful', flash: ['year', '#ffd27a'],
      cues: {year: '1613', isang: 'isang', entry: 'adobo de', ng: 'Adobo ng'}},
    {id: 'oldname', opens: 'Eh ano', grade: 'night', mood: 'worried',
      cues: {dati: 'dati', walang: 'Walang'}},
    {id: 'ask', opens: 'Kayo', grade: 'sunny', mood: 'happy',
      cues: {toyo: 'toyo', wala: 'walang', comment: 'I-comment'}},
    {id: 'regions', opens: 'May adobong', grade: 'day', mood: 'happy',
      cues: {puti: 'puti', bicol: 'Bicol', gata: 'gata'}},
    {id: 'next', opens: 'Sunod', grade: 'sunny', mood: 'happy', flash: ['halo', '#fff'],
      cues: {halo: 'halo-halo', follow: 'I-follow'}},
  ],
};
