// Ang Lata ni Lola (Part 2): its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,
  keywords: ['lata', 'tinawanan', 'sobre', 'sulat', 'burol', 'kabaong', 'baraha', 'selfie', 'titulo', 'pangalan', 'lupa', 'kumatok', 'bunso', 'wala', 'ulam', 'umiyak', 'karinderya', 'babaeng', 'apo', 'i-follow'],
  scenes: [
    {id: 'recap', opens: 'Lata lang', grade: 'gold', mood: 'worried', cues: {}},
    {id: 'wake', opens: 'Tama', grade: 'night', mood: 'worried', cues: {}},
    {id: 'title', opens: 'Ang karinderya', grade: 'gold', mood: 'hopeful', cues: {}},
    {id: 'visit', opens: 'Kumalat', grade: 'day', mood: 'worried', cues: {}},
    {id: 'reopen', opens: 'Binuksan', grade: 'day', mood: 'hopeful', cues: {}},
    {id: 'woman', opens: 'Pero kinagabihan', grade: 'night', mood: 'worried', cues: {}},
  ],
};
