import type { BRIEF_GENRES as ContractGenres, Maturity } from '../../../shared/contract.ts';
import { MATURE_WORD } from '../catalog/maturity.ts';

/**
 * The twelve brief genres, in brief order. The contract is imported for its types only, so this
 * is the server's copy; its type is the contract's tuple, so any drift fails the typecheck.
 */
export const BRIEF_GENRES: typeof ContractGenres = [
  'Action',
  'Adventure',
  'Fantasy',
  'Romance',
  'Drama',
  'Thriller',
  'Mystery',
  'Horror',
  'Slice of Life',
  'Isekai',
  'Psychological',
  'Comedy',
];

export type BriefGenre = (typeof BRIEF_GENRES)[number];

/** A mature title in a library carries its mark among its genres. That needs no column of its own, and the library's search finds it. */
export function maturityIn(genres: string[]): Maturity {
  if (genres.includes(MATURE_WORD.explicit)) return 'explicit';
  return genres.includes(MATURE_WORD.suggestive) ? 'suggestive' : 'general';
}
