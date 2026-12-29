// Ang Lata ni Lola (Part 1): its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,
  keywords: ['mana', 'lata', 'lola', 'apat', 'karinderya', 'nangungutang', 'manghihiram', 'ben', 'riza', 'christian', 'sarado', 'kariton', 'turon', 'walang', 'kumalansing', 'ilalim', 'i-follow'],
  scenes: [
    {id: 'hook', opens: 'Ito raw', grade: 'gold', mood: 'worried', cues: {tin: 'Lata', lola: 'Lola', kuya: 'Sabi', thread: 'sinulid'}},
    {id: 'care', opens: 'Apat', grade: 'gold', mood: 'hopeful', cues: {cook: 'nagluluto', late: 'nagpupuyat', feed: 'Sinusubuan', feet: 'hinihilot', sleep: 'makatulog'}},
    {id: 'sibs', opens: 'Ang mga', grade: 'day', mood: 'worried', flash: ['video', '#fff'], cues: {video: 'video', take: 'Tatlong take', kuya: 'Si Kuya', money: 'Manghihiram'}},
    {id: 'letter', opens: 'Binasa', grade: 'gold', mood: 'worried', cues: {ben: 'Ben', riza: 'Riza', christian: 'Christian', tin: 'lata', laugh: 'Tawa'}},
    {id: 'struggle', opens: 'Tatlong buwan', grade: 'day', mood: 'hopeful', cues: {ate: 'Si Ate', me: 'Ako', turon: 'Turon'}},
    {id: 'year', opens: 'Isang taon', grade: 'night', mood: 'worried', cues: {food: 'naghanda', none: 'Walang', jeep: 'dyip', rattle: 'kumalansing'}},
    {id: 'open', opens: 'Kinuha', grade: 'evening', mood: 'hopeful', cues: {pry: 'sinungkit', think: 'Akala', under: 'ilalim', sit: 'napaupo', ask: 'Ano', follow: 'I-follow'}},
  ],
};
