
export class SeededRandom {

  private state: number;

  constructor(seed: number = 12345) {
    this.state = seed >>> 0;
  }

  // Generate a stable random number.

  next(): number {

    this.state = (
      Math.imul(this.state, 1664525)
      + 1013904223
    ) >>> 0;

    return this.state / 4294967296;
  }

  // Random decimal between two values.

  range(min: number, max: number): number {

    return min + this.next() * (max - min);

  }

  // Random whole number.

  integer(min: number, max: number): number {

    return Math.floor(
      this.range(min, max + 1)
    );

  }

  // Select a random item.

  pick<T>(items: readonly T[]): T {

    if (items.length === 0) {
      throw new Error('Cannot pick from empty array');
    }

    return items[
      this.integer(0, items.length - 1)
    ]!;

  }

  // Probability-based selection.

  chance(probability: number): boolean {

    return this.next() < probability;

  }

  // Random rotation.

  rotation(): number {

    return this.range(0, Math.PI * 2);

  }

  // Random object size.

  scale(min = 0.8, max = 1.2): number {

    return this.range(min, max);

  }

}

// Convert scene text into a repeatable seed.

export function seedFromText(text: string): number {

  let hash = 2166136261;

  for (let i = 0; i < text.length; i++) {

    hash ^= text.charCodeAt(i);

    hash = Math.imul(hash, 16777619);

  }

  return hash >>> 0;

}
