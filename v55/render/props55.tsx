// V5.5 props: food bowl (feeding interaction). Same flat material style as the M3 props.
import React from 'react';
type V = [number, number, number];
export function FoodBowl({p, full = 1}: {p: V; full?: number}) {
  return <group position={p}>
    <mesh position={[0, -.005, 0]}><cylinderGeometry args={[.085, .06, .05, 20]} /><meshStandardMaterial color="#3d6fa3" /></mesh>
    <mesh position={[0, .021, 0]}><cylinderGeometry args={[.072, .072, .006, 20]} /><meshStandardMaterial color={full > .2 ? '#a8693a' : '#2c4f75'} /></mesh>
  </group>;
}
