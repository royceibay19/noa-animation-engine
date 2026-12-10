// The ONLY place M4/M5 import V4 code (read-only reuse of approved components, noa-engine @ v4.2.1).
import type {} from '@react-three/fiber'; // three.js JSX element typings
export {Noa2D} from '../../../noa-engine/src/characters/noa/Noa2D';
export {WardrobeSystem} from '../../../noa-engine/src/characters/wardrobe/WardrobeSystem';
export {getCharacter} from '../../../noa-engine/src/characters/core/CharacterRegistry';
export {default as noaDesign} from '../../../noa-engine/src/characters/noa/CharacterDesign.json';
export {LightingSystem} from '../../../noa-engine/src/LightingSystem';
export {FloodedStreetSet} from '../../../noa-engine/src/environments/sets/FloodedStreetSet';
export {RiverbankSet} from '../../../noa-engine/src/environments/sets/RiverbankSet';
export {LandscapeDetails} from '../../../noa-engine/src/environments/GlobalGraphics';
export {Box, Cylinder, Sphere, Floor} from '../../../noa-engine/src/environments/core/Geometry';
export {ToonMaterial} from '../../../noa-engine/src/environments/core/ToonMaterial';
export {SeededRandom, seedFromText} from '../../../noa-engine/src/environments/procedural/SeededRandom';
export {BedroomSet} from '../../../noa-engine/src/environments/sets/BedroomSet';
