import React from 'react';
import {registerRoot,Composition,AbsoluteFill,Audio,staticFile,useCurrentFrame} from 'remotion';
import {StoryScene} from './ScenePreview';
import data from './preview.json';
function Preview({story}:any){const frame=useCurrentFrame();return <AbsoluteFill><StoryScene story={story} frame={frame} overlays={false}/><Audio src={staticFile(story.narration.file)}/></AbsoluteFill>}
registerRoot(()=> <Composition id="V58-Preview" component={Preview} durationInFrames={data.durationInFrames} fps={30} width={540} height={960} defaultProps={{story:data}}/>);
