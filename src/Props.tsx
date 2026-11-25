
import React from 'react';

export type PropType =
  | 'none'
  | 'wallet'
  | 'bag'
  | 'phone'
  | 'money';

export function StoryProp({
  type,
}: {
  type: PropType;
}) {
  if (type === 'none') return null;

  if (type === 'wallet') {
    return (
      <group>
        <mesh castShadow>
          <boxGeometry args={[0.25, 0.16, 0.06]} />
          <meshStandardMaterial color="#79513c" />
        </mesh>

        <mesh position={[0.07, 0, 0.035]}>
          <boxGeometry args={[0.12, 0.05, 0.02]} />
          <meshStandardMaterial color="#a27651" />
        </mesh>
      </group>
    );
  }

  if (type === 'phone') {
    return (
      <group>
        <mesh castShadow>
          <boxGeometry args={[0.12, 0.23, 0.025]} />
          <meshStandardMaterial color="#20232b" />
        </mesh>

        <mesh position={[0, 0, 0.014]}>
          <planeGeometry args={[0.10, 0.20]} />
          <meshBasicMaterial color="#8eb5c9" />
        </mesh>
      </group>
    );
  }

  if (type === 'money') {
    return (
      <group>
        <mesh castShadow>
          <boxGeometry args={[0.23, 0.12, 0.025]} />
          <meshStandardMaterial color="#87aa79" />
        </mesh>

        <mesh position={[0, 0, 0.014]}>
          <circleGeometry args={[0.035, 24]} />
          <meshBasicMaterial color="#416b4e" />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[0, -0.16, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.28, 0.32, 0.14]} />
        <meshStandardMaterial color="#c9a275" />
      </mesh>

      <mesh position={[0, 0.19, 0]}>
        <torusGeometry args={[0.09, 0.012, 8, 24]} />
        <meshStandardMaterial color="#79513c" />
      </mesh>
    </group>
  );
}
