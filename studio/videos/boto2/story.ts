// Ang Presyo ng Isang Boto? Part 2: ang hatol. Scenes open on the words that start them.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,
  keywords: ['boto', 'hatol', 'guilty', 'kailangan', 'puwesto', 'kriminal', 'alegasyon', 'pera'],
  scenes: [
    {id: 'wait', opens: 'Tapos na', grade: 'night', mood: 'worried', cues: {}},
    {id: 'vote', opens: 'Noong ikalabimpito', grade: 'night', mood: 'worried', cues: {}},
    {id: 'charge', opens: 'Isang paratang', grade: 'night', mood: 'worried', cues: {}},
    {id: 'need', opens: 'Labing-apat', grade: 'night', mood: 'worried', cues: {}},
    {id: 'verdict', opens: 'Ang hatol', grade: 'night', mood: 'worried', cues: {}},
    {id: 'next', opens: 'Ibig sabihin,', grade: 'night', mood: 'worried', cues: {}},
    {id: 'note', opens: 'Tandaan,', grade: 'night', mood: 'worried', cues: {}},
    {id: 'end', opens: 'Sang-ayon', grade: 'night', mood: 'worried', cues: {}},
  ],
};
