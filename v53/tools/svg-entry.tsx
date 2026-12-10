// Test entry (bundled for Node by v53/tools/svgkit.mjs): SVG markup of M3's RigSvg vs V5.3's RigSvg53 for the same pose.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {RigSvg} from '../../m3/render/RigSvg';
import {svgMarkup} from '../render/Character53';
import type {CastEntry} from '../render/Character53';
export const m3Markup = (pose: any, character: string) => renderToStaticMarkup(<RigSvg pose={pose} character={character} />);
export const v53Markup = (pose: any, entry: CastEntry) => svgMarkup(pose, entry);
