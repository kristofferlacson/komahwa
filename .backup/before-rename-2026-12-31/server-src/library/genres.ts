import type { BRIEF_GENRES as ContractGenres } from '../../../shared/contract.ts';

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
