// Pixel regression entry (tools only): the V5.2 player and the V5.3 player side by side, same props.
import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Player52} from '../../../v52/render/Player52';
import {Player53} from '../../render/Player53';
const Root = () => <>
  <Composition id="P52" component={Player52 as never} durationInFrames={2000} fps={30} width={1080} height={1920} defaultProps={{} as never} />
  <Composition id="P53" component={Player53 as never} durationInFrames={2000} fps={30} width={1080} height={1920} defaultProps={{} as never} />
</>;
registerRoot(Root);
