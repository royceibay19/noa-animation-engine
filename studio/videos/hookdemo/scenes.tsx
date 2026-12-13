// The demo: the ready-made opening in Aling Nena's store.
import React from 'react';
import type {P} from '../../parts/kit.tsx';
import {Opening} from '../../parts/hook.tsx';
import {Light, Floor} from '../../parts/set.tsx';
import {Store, Counter} from '../../parts/props/store.tsx';
import {TuronPlate} from '../../parts/food/turon.tsx';

function Hook({t, c, d}: P) {
  return <Opening t={t} d={d} question="ESPANYOL ANG TURON?!" then={{say: 'BAKIT SAGING?', at: c('bakit')}}>
    <Light back="#9ADCF8" fill={['#FFF8EA', '#B89066', 1.05]} sun={['#FFE2A8', 2.3, [-4, 5.5, 4]]} rim={['#FFF0D0', .9]} haze={[12, 40]} />
    <Floor color="#D8C6A4" />
    <Store at={[0, 0, -.9]} />
    <Counter at={[0, 0, .22]} tags={false} />
    <TuronPlate at={[-.3, .81, .5]} turn={-.2} scale={.4} />
  </Opening>;
}
export const WORLDS = {hook: Hook};
