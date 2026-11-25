
import React from 'react';

import { Composition } from 'remotion';

import { Episode } from './Episode';

import {
  NoaPreview,
} from './characters/noa/NoaPreview';

import {
  CharacterDesigner,
} from './characters/designer/CharacterDesigner';

import {
  EnvironmentPreview,
} from './environments/EnvironmentPreview';

import {
  WorldPreview,
} from './world/WorldPreview';

// NOA ANIMATION ENGINE V2.7.1
// PREMIUM CINEMATIC 2.5D ENGINE

export const Root = () => {

  return (

    <>

      {/* MAIN EPISODE */}

      <Composition
        id="NoaEpisode"
        component={Episode}
        durationInFrames={840}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* CHARACTER PREVIEW */}

      <Composition
        id="NoaCharacterPreview"
        component={NoaPreview}
        durationInFrames={630}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* CHARACTER DESIGNER */}

      <Composition
        id="CharacterDesigner"
        component={CharacterDesigner}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* 3D ENVIRONMENT GALLERY */}

      <Composition
        id="EnvironmentPreview"
        component={EnvironmentPreview}
        durationInFrames={540}
        fps={30}
        width={1080}
        height={1920}
      />

      {/* PERSISTENT 2.5D CINEMATIC WORLD */}

      <Composition
        id="WorldPreview"
        component={WorldPreview}
        durationInFrames={840}
        fps={30}
        width={1080}
        height={1920}
      />

    </>

  );

};
