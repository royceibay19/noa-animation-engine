
import { seedFromText } from './SeededRandom';
import type { ObjectType } from './ObjectLibrary';

export function getEnvironmentDirection(
  environment: string,
  caption: string
) {
  const text = caption.toLowerCase();

  let theme = 'general';

  let objects: ObjectType[] = [
    'book', 'clock', 'plant'
  ];

  if (
    /money|financial|afford|spending|bought|guilt|earned|saving|buying/.test(text)
  ) {
    theme = 'financial';

    objects = [
      'money', 'coin', 'receipt',
      'clock', 'shoppingBag', 'question'
    ];
  }

  else if (
    /think|worry|fear|anxiety|mistake|noticed/.test(text)
  ) {
    theme = 'overthinking';

    objects = [
      'question', 'clock',
      'receipt', 'book', 'phone'
    ];
  }

  else if (
    /work|office|job|stress|burnout/.test(text)
  ) {
    theme = 'work';

    objects = [
      'laptop', 'coffee',
      'phone', 'book', 'clock'
    ];
  }

  else if (
    /alone|lonely|sad|friend|relationship/.test(text)
  ) {
    theme = 'emotional';

    objects = [
      'phone', 'book',
      'clock', 'plant'
    ];
  }

  return {
    environment,
    theme,
    objects,
    seed: seedFromText(environment + caption)
  };
}
