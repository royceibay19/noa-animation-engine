// Ang Presyo ng Isang Boto? Part 1: its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,
  keywords: ['boto', 'milyong', 'bilyon', 'tseke', 'ebidensya', 'totoo', 'abangan'],
  scenes: [
    {id: 'question', opens: 'Isang boto', grade: 'night', mood: 'worried', cues: {}},
    {id: 'vote', opens: 'Sa ikalabimpito', grade: 'night', mood: 'worried', cues: {}},
    {id: 'charge', opens: 'Isang paratang', grade: 'night', mood: 'worried', cues: {}},
    {id: 'money', opens: 'Sabi ni', grade: 'night', mood: 'worried', cues: {}},
    {id: 'billion', opens: 'Isang political', grade: 'night', mood: 'worried', cues: {}},
    {id: 'end', opens: 'Totoo', grade: 'night', mood: 'worried', cues: {}},
  ],
};
