// Ang Tahian ni Lola (Part 1): its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,
  keywords: ['sulat', 'tinahi', 'sinulid', 'nanay', 'umalis', 'kumatok', 'namutla', 'ibalik', 'part'],
  scenes: [
    {id: 'hook', opens: 'Dalawampung', grade: 'night', mood: 'mystery', cues: {}},
    {id: 'home', opens: 'Pagkatapos', grade: 'day', mood: 'sad', cues: {}},
    {id: 'drawer', opens: 'Binuksan', grade: 'gold', mood: 'mystery', cues: {}},
    {id: 'knock', opens: 'Kinuha', grade: 'night', mood: 'worried', cues: {}},
  ],
};
