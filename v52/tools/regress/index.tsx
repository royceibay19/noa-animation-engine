// English pixel regression entry (tools only): the V5.1 player and the V5.2 player side by side, same props.
import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Player51} from '../../../v51/render/Player51';
import {Player52} from '../../render/Player52';
const Root = () => <>
  <Composition id="P51" component={Player51 as never} durationInFrames={2000} fps={30} width={1080} height={1920} defaultProps={{} as never} />
  <Composition id="P52" component={Player52 as never} durationInFrames={2000} fps={30} width={1080} height={1920} defaultProps={{} as never} />
</>;
registerRoot(Root);
