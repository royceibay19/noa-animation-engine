
import React from 'react';

import {
  DataTexture,
  RedFormat,
  NearestFilter,
} from 'three';

// NOA ENVIRONMENT ENGINE V2.5.1
// PROFESSIONAL TOON MATERIAL SYSTEM

const createGradient = (values: number[]) => {

  const texture = new DataTexture(
    new Uint8Array(values),
    values.length,
    1,
    RedFormat
  );

  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return texture;

};

// REUSABLE SHADING STYLES

const gradients = {

  soft: createGradient([
    90, 135, 180, 220, 255
  ]),

  classic: createGradient([
    75, 165, 255
  ]),

  dramatic: createGradient([
    35, 110, 255
  ]),

  flat: createGradient([
    190, 255
  ]),

};

export type ToonStyle = keyof typeof gradients;

type ToonMaterialProps = {
  color: string;
  style?: ToonStyle;
  emissive?: string;
  emissiveIntensity?: number;
};

export function ToonMaterial({
  color,
  style = 'soft',
  emissive = '#000000',
  emissiveIntensity = 0,
}: ToonMaterialProps) {

  return (
    <meshToonMaterial
      color={color}
      gradientMap={gradients[style]}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
    />
  );

}
