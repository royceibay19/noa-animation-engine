
// V2.1 - SCENE CAST CONFIGURATION

export type SceneCastMember = {
  id: string;
  emotion?: string;
  motion?: string;
  position?: [number, number, number];
  scale?: number;
};

export function getCastPosition(
  index: number,
  total: number
): [number, number, number] {

  if (total === 1) {
    return [0.65, 0, -0.15];
  }

  const side = index % 2 === 0 ? 1 : -1;

  const row = Math.floor(index / 2);

  return [
    side * (0.95 + row * 0.85),
    0,
    -0.45 - row * 0.6
  ];

}
