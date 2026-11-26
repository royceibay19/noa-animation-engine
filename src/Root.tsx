import {WorldTransformationsPreview} from './WorldTransformationsPreview';
import {PhysicalInteractionsPreview} from './PhysicalInteractionsPreview';
import {EnvironmentalActivitiesPreview} from './EnvironmentalActivitiesPreview';
import {TrafficWorldPreview} from './TrafficWorldPreview';
import {SupportingActivitiesPreview} from './SupportingActivitiesPreview';
import {InteractiveBuildingsPreview} from './InteractiveBuildingsPreview';
import {LivingWorldPreview} from './LivingWorldPreview';
import {AutomaticDirectorPreview,automaticFrames} from './AutomaticDirectorPreview';
import {SynchronizedProductionPreview,synchronizedFrames} from './SynchronizedProductionPreview';
import {FinalProductionPreview} from './FinalProductionPreview';
import {DirectorPreview} from './DirectorPreview';
import {DestructionPreview} from './DestructionPreview';
import {CrowdPreview} from './CrowdPreview';
import {WeatherDetailPreview} from './WeatherDetailPreview';
import {GraphicsPreview} from './GraphicsPreview';
import {BalancePreview} from './BalancePreview';
import {RiverbankPreview} from './RiverbankPreview';
import {WaterPreview} from './WaterPreview';
import { ActionPreview } from './ActionPreview';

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

      <Composition id="WorldTransformationsPreview" component={WorldTransformationsPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="PhysicalInteractionsPreview" component={PhysicalInteractionsPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="EnvironmentalActivitiesPreview" component={EnvironmentalActivitiesPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="TrafficWorldPreview" component={TrafficWorldPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="SupportingActivitiesPreview" component={SupportingActivitiesPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="InteractiveBuildingsPreview" component={InteractiveBuildingsPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="LivingWorldPreview" component={LivingWorldPreview} durationInFrames={600} fps={30} width={1080} height={1920}/>
      <Composition id="DirectorPreview" component={DirectorPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>
      <Composition id="FinalProductionPreview" component={FinalProductionPreview} durationInFrames={840} fps={30} width={1080} height={1920}/>
      <Composition id="SynchronizedProductionPreview" component={SynchronizedProductionPreview} durationInFrames={synchronizedFrames} fps={30} width={1080} height={1920}/>
      <Composition id="AutomaticDirectorPreview" component={AutomaticDirectorPreview} durationInFrames={automaticFrames} fps={30} width={1080} height={1920}/>
      <Composition id="DestructionPreview" component={DestructionPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>
      <Composition id="WeatherDetailPreview" component={WeatherDetailPreview} durationInFrames={600} fps={30} width={1080} height={1920}/>
      <Composition id="CrowdPreview" component={CrowdPreview} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="GraphicsPreview" component={GraphicsPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>
      <Composition id="RiverbankPreview" component={RiverbankPreview} durationInFrames={120} fps={30} width={1080} height={1920}/>
      <Composition id="BalancePreview" component={BalancePreview} durationInFrames={150} fps={30} width={1080} height={1920}/>
      <Composition id="ActionPreview" component={ActionPreview} durationInFrames={840} fps={30} width={1080} height={1920} />
      {/* MAIN EPISODE */}

      <Composition id="WaterPreview" component={WaterPreview} durationInFrames={300} fps={30} width={1080} height={1920}/>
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
