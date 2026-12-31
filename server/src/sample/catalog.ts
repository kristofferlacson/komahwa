import type { Format, PublicationStatus, Shelf } from '../../../shared/contract.ts';
import type { BriefGenre } from '../library/genres.ts';

export type CoverMotif = 'speedlines' | 'disc' | 'bars' | 'halftone' | 'slashes' | 'steps' | 'rings' | 'crescent';

export interface SamplePalette {
  /** The flat colour field of the cover. */
  field: string;
  /** Darkest colour: outlines and heavy shapes. */
  ink: string;
  /** The one colour that contrasts with the field. */
  accent: string;
  /** Lightest colour: lettering on the cover, paper in the strips. */
  paper: string;
  /** A darker and a lighter relative of the field, for the full-colour manhwa strips. */
  deep: string;
  soft: string;
}

export interface SampleReading {
  /** Chapter number this mark belongs to. */
  chapter: number;
  completed: boolean;
  /** Where the reader stopped, for a chapter that is not finished. */
  pageIndex?: number;
  hoursAgo: number;
  secondsRead: number;
}

export interface SampleTitle {
  /** Stable id of the demo title, so creating the samples twice never makes a duplicate. */
  key: string;
  name: string;
  /** The name as set on the cover, one entry per line. */
  coverLines: string[];
  format: Format;
  author: string;
  artist: string;
  description: string;
  genres: BriefGenre[];
  tags: string[];
  releaseYear: number;
  publicationStatus: PublicationStatus;
  shelf: Shelf;
  favorite: boolean;
  rating: number | null;
  notes: string | null;
  addedDaysAgo: number;
  palette: SamplePalette;
  motif: CoverMotif;
  /** Manhwa only: draw the strips on a dark background instead of paper. */
  darkGutters?: boolean;
  chapters: { number: number; name: string | null; pages: number }[];
  reading: SampleReading[];
}

/**
 * The demo library: eight invented series (none of these names, people, or stories are real),
 * five manga and three manhwa, spread over every shelf.
 */
export const SAMPLE_TITLES: SampleTitle[] = [
  {
    key: 'ashfall-courier',
    name: 'Ashfall Courier',
    coverLines: ['ASHFALL', 'COURIER'],
    format: 'MANGA',
    author: 'Kanda Reiji',
    artist: 'Kanda Reiji',
    description:
      'In a city buried a little deeper by every eruption, a bike messenger carries sealed letters between districts that no longer speak to each other. Each delivery is a race against the next ashfall.',
    genres: ['Action', 'Thriller', 'Adventure'],
    tags: ['courier', 'post-disaster', 'city'],
    releaseYear: 2022,
    publicationStatus: 'ONGOING',
    shelf: 'READING',
    favorite: true,
    rating: 9,
    notes: 'The chase across the rooftops in chapter 1 is the best opening I have read in a while.',
    addedDaysAgo: 3,
    palette: { field: '#C8102E', ink: '#100C0C', accent: '#F4E9D5', paper: '#F4E9D5', deep: '#7A0A1C', soft: '#F08A7B' },
    motif: 'speedlines',
    chapters: [
      { number: 1, name: 'Last Light Delivery', pages: 12 },
      { number: 2, name: 'The Sealed District', pages: 10 },
      { number: 3, name: 'Grey Snow', pages: 11 },
    ],
    reading: [
      { chapter: 1, completed: true, hoursAgo: 28, secondsRead: 540 },
      { chapter: 2, completed: false, pageIndex: 4, hoursAgo: 3, secondsRead: 210 },
    ],
  },
  {
    key: 'the-lantern-ward',
    name: 'The Lantern Ward',
    coverLines: ['THE LANTERN', 'WARD'],
    format: 'MANGA',
    author: 'Mizuhara Tsumugi',
    artist: 'Mizuhara Tsumugi',
    description:
      'A night-shift nurse notices that the patients in the east ward all describe the same lantern outside a window that has been bricked up for forty years.',
    genres: ['Mystery', 'Horror', 'Psychological'],
    tags: ['hospital', 'night shift', 'slow burn'],
    releaseYear: 2023,
    publicationStatus: 'ONGOING',
    shelf: 'PLAN_TO_READ',
    favorite: false,
    rating: null,
    notes: null,
    addedDaysAgo: 1,
    palette: { field: '#11365C', ink: '#071320', accent: '#F4B63F', paper: '#F3EEE2', deep: '#0A2037', soft: '#5E8FC2' },
    motif: 'disc',
    chapters: [
      { number: 1, name: 'East Ward, 2 A.M.', pages: 9 },
      { number: 2, name: 'The Bricked Window', pages: 12 },
    ],
    reading: [],
  },
  {
    key: 'saltwater-arithmetic',
    name: 'Saltwater Arithmetic',
    coverLines: ['SALTWATER', 'ARITHMETIC'],
    format: 'MANGA',
    author: 'Onodera Haru',
    artist: 'Fujisawa Nao',
    description:
      'Two rival students spend their last school year tutoring each other on the ferry to the mainland, counting down the crossings they have left.',
    genres: ['Slice of Life', 'Drama', 'Romance'],
    tags: ['school', 'island', 'finished series'],
    releaseYear: 2019,
    publicationStatus: 'COMPLETED',
    shelf: 'COMPLETED',
    favorite: true,
    rating: 10,
    notes: 'Quiet and perfect. Reread the ferry chapters before lending it to anyone.',
    addedDaysAgo: 40,
    palette: { field: '#0E7C6B', ink: '#06231F', accent: '#F6EBD3', paper: '#F6EBD3', deep: '#07504A', soft: '#7CCBB6' },
    motif: 'bars',
    chapters: [
      { number: 1, name: 'First Crossing', pages: 8 },
      { number: 2, name: 'Carry the One', pages: 10 },
      { number: 3, name: 'Low Tide', pages: 9 },
      { number: 4, name: 'Remainder', pages: 11 },
    ],
    reading: [
      { chapter: 1, completed: true, hoursAgo: 24 * 34, secondsRead: 410 },
      { chapter: 2, completed: true, hoursAgo: 24 * 33, secondsRead: 520 },
      { chapter: 3, completed: true, hoursAgo: 24 * 32, secondsRead: 470 },
      { chapter: 4, completed: true, hoursAgo: 24 * 31, secondsRead: 600 },
    ],
  },
  {
    key: 'paper-kingdom-blues',
    name: 'Paper Kingdom Blues',
    coverLines: ['PAPER KINGDOM', 'BLUES'],
    format: 'MANGA',
    author: 'Tachibana Sou',
    artist: 'Tachibana Sou',
    description:
      'The three remaining clerks of a town office that no one visits invent ever more elaborate paperwork to keep their department from being closed.',
    genres: ['Comedy', 'Slice of Life'],
    tags: ['office', 'small town', 'gag'],
    releaseYear: 2021,
    publicationStatus: 'HIATUS',
    shelf: 'ON_HOLD',
    favorite: false,
    rating: 6,
    notes: null,
    addedDaysAgo: 26,
    palette: { field: '#F2A900', ink: '#15110A', accent: '#15110A', paper: '#FFF6DE', deep: '#B67800', soft: '#FFD56B' },
    motif: 'halftone',
    chapters: [
      { number: 1, name: 'Form 1-A', pages: 10 },
      { number: 2, name: 'In Triplicate', pages: 9 },
      { number: 3, name: 'The Audit', pages: 13 },
    ],
    reading: [{ chapter: 1, completed: false, pageIndex: 6, hoursAgo: 24 * 21, secondsRead: 260 }],
  },
  {
    key: 'hollow-meridian',
    name: 'Hollow Meridian',
    coverLines: ['HOLLOW', 'MERIDIAN'],
    format: 'MANGA',
    author: 'Shirogane Aoi',
    artist: 'Shirogane Aoi',
    description:
      'A cartographer wakes each morning to find one more street missing from her city, and one more person who insists it was never there.',
    genres: ['Psychological', 'Thriller', 'Mystery'],
    tags: ['maps', 'memory', 'unreliable narrator'],
    releaseYear: 2020,
    publicationStatus: 'ONGOING',
    shelf: 'DROPPED',
    favorite: false,
    rating: 4,
    notes: 'Strong premise, but the first chapter never lets up. Might come back to it.',
    addedDaysAgo: 75,
    palette: { field: '#5A22B5', ink: '#120726', accent: '#FF5C8A', paper: '#F2ECFB', deep: '#35126E', soft: '#A98BE8' },
    motif: 'slashes',
    chapters: [
      { number: 1, name: 'The Missing Street', pages: 14 },
      { number: 2, name: 'Survey', pages: 11 },
    ],
    reading: [{ chapter: 1, completed: true, hoursAgo: 24 * 62, secondsRead: 690 }],
  },
  {
    key: 'the-ninth-stairwell',
    name: 'The Ninth Stairwell',
    coverLines: ['THE NINTH', 'STAIRWELL'],
    format: 'MANHWA',
    author: 'Seo Yun-jae',
    artist: 'Studio Dalmaji',
    description:
      'Every apartment block has eight stairwells. Climbers who find the ninth can keep whatever they carry back down, if they come back down at all.',
    genres: ['Fantasy', 'Action', 'Adventure'],
    tags: ['dungeon', 'climbing', 'full colour'],
    releaseYear: 2024,
    publicationStatus: 'ONGOING',
    shelf: 'READING',
    favorite: false,
    rating: 8,
    notes: null,
    addedDaysAgo: 9,
    palette: { field: '#1B48D8', ink: '#0A1230', accent: '#FF8A3D', paper: '#F5F1E8', deep: '#0F2A8A', soft: '#8FB1FF' },
    motif: 'steps',
    chapters: [
      { number: 1, name: 'Floor Zero', pages: 8 },
      { number: 2, name: 'The Landing', pages: 7 },
      { number: 3, name: 'Handrail', pages: 9 },
      { number: 4, name: 'What Comes Down', pages: 8 },
    ],
    reading: [
      { chapter: 1, completed: true, hoursAgo: 24 * 6, secondsRead: 380 },
      { chapter: 2, completed: true, hoursAgo: 24 * 5, secondsRead: 350 },
      { chapter: 3, completed: false, pageIndex: 3, hoursAgo: 26, secondsRead: 190 },
    ],
  },
  {
    key: 'second-life-lighthouse-keeper',
    name: 'Second Life as a Lighthouse Keeper',
    coverLines: ['SECOND LIFE', 'AS A LIGHTHOUSE', 'KEEPER'],
    format: 'MANHWA',
    author: 'Baek Do-hwa',
    artist: 'Mok Ha-eun',
    description:
      'An overworked harbour clerk wakes up in a storybook kingdom with one job: keep the lamp lit. The sea monsters turn out to be the easy part of the paperwork.',
    genres: ['Isekai', 'Fantasy', 'Comedy'],
    tags: ['reincarnation', 'sea', 'cozy'],
    releaseYear: 2025,
    publicationStatus: 'ONGOING',
    shelf: 'PLAN_TO_READ',
    favorite: false,
    rating: null,
    notes: null,
    addedDaysAgo: 5,
    palette: { field: '#067A55', ink: '#04241A', accent: '#FFD23F', paper: '#F4F2E6', deep: '#034C36', soft: '#7AD3A8' },
    motif: 'rings',
    chapters: [
      { number: 1, name: 'The Lamp', pages: 6 },
      { number: 2, name: 'Tide Tables', pages: 8 },
    ],
    reading: [],
  },
  {
    key: 'velvet-static',
    name: 'Velvet Static',
    coverLines: ['VELVET', 'STATIC'],
    format: 'MANHWA',
    author: 'Han Mi-rae',
    artist: 'Han Mi-rae',
    description:
      'A late-night radio host and the caller who phones in every Thursday fall for each other one song request at a time, without ever sharing a room.',
    genres: ['Romance', 'Drama'],
    tags: ['radio', 'night', 'finished series'],
    releaseYear: 2021,
    publicationStatus: 'COMPLETED',
    shelf: 'COMPLETED',
    favorite: false,
    rating: 7,
    notes: null,
    addedDaysAgo: 18,
    palette: { field: '#BF1650', ink: '#26030F', accent: '#FFE1A8', paper: '#FBF1EC', deep: '#7A0B32', soft: '#F58FB0' },
    motif: 'crescent',
    darkGutters: true,
    chapters: [
      { number: 1, name: 'Dead Air', pages: 7 },
      { number: 2, name: 'Request Line', pages: 6 },
      { number: 3, name: 'Sign-Off', pages: 10 },
    ],
    reading: [
      { chapter: 1, completed: true, hoursAgo: 24 * 16, secondsRead: 300 },
      { chapter: 2, completed: true, hoursAgo: 24 * 15, secondsRead: 280 },
      { chapter: 3, completed: true, hoursAgo: 24 * 14, secondsRead: 450 },
    ],
  },
];
