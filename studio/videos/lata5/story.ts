// Ang Lata ni Lola (Part 5): its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,
  keywords: ['susi', 'kahon', 'sulat', 'mana', 'pagsubok', 'rosario', 'karinderya', 'gutom', 'patawad', 'pamilya', 'thingify', 'hiwaga'],
  scenes: [
    {id: 'box', opens: 'Pinagdikit', grade: 'gold', mood: 'worried', cues: {}},
    {id: 'letter', opens: 'Binasa', grade: 'night', mood: 'worried', cues: {}},
    {id: 'family', opens: 'Napaiyak', grade: 'day', mood: 'worried', cues: {}},
    {id: 'open', opens: 'Kinabukasan', grade: 'day', mood: 'worried', cues: {}},
    {id: 'end', opens: 'Lola,', grade: 'gold', mood: 'worried', cues: {}},
  ],
};
