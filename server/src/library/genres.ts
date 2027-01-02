import type { BRIEF_GENRES, Maturity } from '../../../shared/contract.ts';
import { MATURE_WORD } from '../catalog/maturity.ts';

export type BriefGenre = (typeof BRIEF_GENRES)[number];

/** A mature title in a library carries its mark among its genres. That needs no column of its own, and the library's search finds it. */
export function maturityIn(genres: string[]): Maturity {
  if (genres.includes(MATURE_WORD.explicit)) return 'explicit';
  return genres.includes(MATURE_WORD.suggestive) ? 'suggestive' : 'general';
}
