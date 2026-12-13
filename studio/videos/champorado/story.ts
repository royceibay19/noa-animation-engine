// The champorado story: its scenes, the words that start them, and the words worth shouting.
import type {Story} from '../../engine/types.ts';

export const story: Story = {
  calm: true,   // the first version made the viewer dizzy: the camera moves only at a few moments
  keywords: ['champorado', 'pera', 'migo', 'mexico', 'kakaw', 'pambayad', 'champurrado', 'mais', 'galyon', 'acapulco', 'maynila', 'malagkit', 'diskarte', 'tuyo', 'alat', 'tamis', 'i-comment', 'pancit', 'i-follow'],
  scenes: [
    {id: 'hook', opens: 'Alam', grade: 'sunny', mood: 'happy', cues: {link: 'may', money: 'dating'}},
    {id: 'rain', opens: 'Maulan', grade: 'evening', mood: 'hopeful',
      cues: {hungry: 'Gutom', tatay: 'Nagluluto', ask: 'Tay', far: 'Anak'}},
    {id: 'mexico', opens: 'Sa lumang', grade: 'sunny', mood: 'happy', flash: ['mexico', '#ffd27a'],
      cues: {mexico: 'Mexico', beans: 'buto', money: 'pambayad', drink: 'Iniinom', thick: 'champurrado', corn: 'mais'}},
    {id: 'ship', opens: 'Tapos', grade: 'sunny', mood: 'hopeful', flash: ['ship', '#fff'],
      cues: {cacao: 'kakaw', ship: 'galyon', years: 'Mahigit', boats: 'barko', from: 'Acapulco', to: 'Maynila'}},
    {id: 'bigas', opens: 'Walang masa', grade: 'gold', mood: 'happy',
      cues: {noProblem: 'Walang problema', rice: 'Malagkit', swap: 'ipinalit', clever: 'Diskarte'}},
    {id: 'tuyo', opens: 'Eh', grade: 'evening', mood: 'happy', flash: ['tuyo', '#fff'],
      cues: {tuyo: 'tuyo', salt: 'alat', bitter: 'pait', sweet: 'tamis'}},
    {id: 'love', opens: 'Pero alam', grade: 'gold', mood: 'hopeful', cues: {best: 'pinakamasarap', cooked: 'nagluto'}},
    {id: 'ask', opens: 'Kayo', grade: 'sunny', mood: 'happy', cues: {who: 'sino', comment: 'I-comment'}},
    {id: 'next', opens: 'Sunod', grade: 'evening', mood: 'happy', flash: ['pancit', '#fff'], cues: {pancit: 'pancit', follow: 'I-follow'}},
  ],
};
