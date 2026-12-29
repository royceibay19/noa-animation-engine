// hookcheck.mjs paints heads in a marker colour to find out whether a face is in the picture. A live player has no such setting (asking for it throws).
import {getInputProps, getRemotionEnvironment} from 'remotion';
export const probeColour = () => getRemotionEnvironment().isPlayer ? undefined : (getInputProps() as {probe?: string}).probe;
