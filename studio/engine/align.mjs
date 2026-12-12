// Gives every word of the script the time it is said in the recording.
import {alignScript} from './align-core.mjs';

const ENOUGH = .8;   // share of the script's letters heard in the recording

export function align(script, heard, duration) {
  const {words, charMatch} = alignScript(script, heard);
  if (charMatch < ENOUGH) throw Error(`the recording does not match the script (only ${Math.round(charMatch * 100)}% of it was heard). Is this the right MP3?`);
  return {ready: true, duration, words, alignment: {charMatch}};
}
