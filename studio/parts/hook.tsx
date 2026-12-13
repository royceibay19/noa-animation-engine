// The ready-made opening: a face, the thing the video is about, the question in big words and movement,
// all from the very first frame, then a new shot at `turn` seconds. Judge it with hookcheck.mjs.
import React from 'react';
import {Fly, Banner, jump, cut} from './kit.tsx';
import type {Stop, Key, V} from './kit.tsx';
import {Person} from './set.tsx';
import {headline} from '../lib/text.ts';
import type {Who} from '../lib/toon.ts';

type Props = {
  t: number; d: number;
  /** the surprise, in as few words as possible */
  question: string;
  /** the next question, and when the voice asks it (usually a cue: c('name')) */
  then?: {say: string; at: number};
  who?: Who;
  turn?: number;
  /** the place and the thing: the person stands at x .46, so put the thing near x -.3, at counter height */
  children: React.ReactNode;
};
const AT: V = [.46, 0, .72], SIZE = .78;

export function Opening({t, d, question, then, who = 'noa', turn = 1.2, children}: Props) {
  const stops: Stop[] = [[0, [.1, 1.55, 4.5], [.06, 1.12, .5]], [turn - .05, [.08, 1.5, 3.7], [.08, 1.14, .5]],
    ...cut(turn, [.22, 1.34, 3.15], [.42, 1.17, .65]), [d, [.28, 1.38, 3.45], [.4, 1.17, .65]]];
  const keys: Key[] = [{at: 0, face: 'shocked', arms: 'cheer', look: 0}, {at: turn, face: 'think', arms: 'chin', tilt: -8}];
  return <>
    <Fly t={t} stops={stops} />
    {children}
    <Person who={who} keys={keys} at={AT} size={SIZE} t={t} hop={jump(t, .05, .16) + jump(t, turn, .1)} />
    <Banner t={t} at={-1} until={then?.at} stops={stops} svg={headline(question)} y={.6} share={.9} />
    {then && <Banner t={t} at={then.at} stops={stops} svg={headline(then.say)} y={.62} share={.9} />}
  </>;
}
