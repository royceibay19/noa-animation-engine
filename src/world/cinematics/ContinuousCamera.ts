
import {
  getNarrativeCamera
} from './camera/NarrativeCameraDirector';

export function getContinuousCamera(
  frame: number,
  duration: number
) {

  return getNarrativeCamera(
    frame,
    duration
  );

}
