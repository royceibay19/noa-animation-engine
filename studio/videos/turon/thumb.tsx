// The turon thumbnail: Aling Nena's store, the whole cast, a very large turon.
import React from 'react';
import {Stage} from '../../parts/stage.tsx';
import {Fly} from '../../parts/kit.tsx';
import {Person, Light, Floor, Glow} from '../../parts/set.tsx';
import {Store, Counter} from '../../parts/props/store.tsx';
import {TuronPlate} from '../../parts/food/turon.tsx';
import {ThumbFrame} from '../../parts/thumbframe.tsx';

const LABELS: Record<string, string> = {facebook: 'ALAM MO BA? 🤔', tiktok: 'PANOORIN MO! 👀', instagram: '4 NA HAKBANG! 🍌'};

export default function Thumb({platform}: {platform: string}) {
  return <ThumbFrame title={[['BAKIT', 68], ['TURON?', 106]]} label={LABELS[platform]}
    arrow={{path: 'M486 315 C545 410 540 520 478 590', x: 478, y: 590, angle: 130}}>
    <Stage time="sunny" width={540} height={960}>
      <Fly t={0} stops={[[0, [0, 1.9, 6.2], [0, 2.08, 0]]]} />
      <Light back="#9ADCF8" fill={['#FFF8EA', '#B89066', 1.05]} sun={['#FFE2A8', 2.3, [-4, 5.5, 4]]} rim={['#FFF0D0', .9]} />
      <Floor color="#D8C6A4" />
      <Store at={[0, 0, -.9]} />
      <Person who="nena" face="laugh" arms="cheer" at={[0, .3, -.3]} size={1.05} t={0} />
      <Counter at={[0, 0, .22]} tags={false} />
      <Person who="empleyado" face="shocked" arms="cheer" at={[-.84, .62, .7]} size={.72} t={0} />
      <Person who="guwardiya" wear={['mustache']} face="happy" arms="reach" at={[.84, .62, .7]} size={.72} t={0} />
      <Glow at={[0, 1.5, 1.25]} size={1.9} color="#FFC83C" strength={.55} />
      <TuronPlate at={[0, 1.2, 1.6]} turn={-.2} scale={.66} />
      <Person who="noa" face="shocked" arms="cheer" at={[-.4, .34, 2.3]} size={.66} t={0} />
      <Person who="bata" face="laugh" arms="cheer" at={[.43, .38, 2.3]} size={.52} t={0} />
    </Stage>
  </ThumbFrame>;
}
