// The halo-halo story: its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  keywords: ['halo-halo', 'hapon', 'historyador', 'halo', 'hinahalo', 'bago', 'giyera', 'mongo-ya', 'monggo', 'yelo', 'asukal', 'gatas', 'sampung', 'sentimo', '1902', 'amerikano', 'maynila', 'saging', 'saba', 'langka', 'kaong', 'nata', 'ube', 'leche', 'flan', 'nawala', 'i-comment', 'mexico', 'champorado', 'i-follow'],
  scenes: [
    {id: 'hook', opens: 'Galing', grade: 'sunny', mood: 'happy', cues: {}},
    {id: 'name', opens: 'Oo', grade: 'sunny', mood: 'happy', flash: ['halo', '#fff'],
      cues: {historian: 'historyador', name: 'Ang pangalan', halo: 'halo kasi', mix: 'hinahalo'}},
    {id: 'stall', opens: 'Pero saan', grade: 'gold', mood: 'hopeful', flash: ['before', '#ffd27a'],
      cues: {before: 'Bago ang', japanese: 'Hapon dito', mongoya: 'mongo-ya', beans: 'matamis', ice: 'dinurog', sugar: 'asukal', milk: 'gatas', price: 'Sampung'}},
    {id: 'ice', opens: 'Eh saan', grade: 'day', mood: 'happy', flash: ['year', '#fff'],
      cues: {year: 'Noong', americans: 'Amerikano', manila: 'Maynila'}},
    {id: 'toppings', opens: 'Tapos', grade: 'sunny', mood: 'happy',
      cues: {saba: 'saging', langka: 'langka', kaong: 'kaong', nata: 'nata', ube: 'ube', flan: 'leche'}},
    {id: 'gone', opens: 'At ang', grade: 'night', mood: 'worried',
      cues: {gone: 'Nawala'}},
    {id: 'ask', opens: 'Kayo', grade: 'sunny', mood: 'happy',
      cues: {ube: 'ube', flan: 'leche', comment: 'I-comment'}},
    {id: 'next', opens: 'Sunod', grade: 'evening', mood: 'happy', flash: ['champorado', '#fff'],
      cues: {mexico: 'Mexico', champorado: 'champorado', follow: 'I-follow'}},
  ],
};
