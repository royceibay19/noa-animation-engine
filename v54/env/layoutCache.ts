// Pure layout cache shared by staging / world / QC (the renderer has its own in EnvSet.tsx).
import {buildLayout} from './families.ts';
import type {EnvCtx} from './families.ts';
const cache = new Map<string, ReturnType<typeof buildLayout>>();
export function layoutFor(key: string, seed: number, ctx: EnvCtx) {
  const k = `${key}|${seed}|${ctx.timeOfDay}|${ctx.weather}`;
  if (!cache.has(k)) cache.set(k, buildLayout(key, seed, ctx));
  return cache.get(k)!;
}
