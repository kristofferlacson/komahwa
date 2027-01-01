import type { MatureLevel, Maturity } from '../../../shared/contract.ts';

/**
 * Which titles are mature, and which of those may be listed at all.
 *
 * AniList marks explicit titles itself and files suggestive ones under Ecchi. It has no mark for
 * titles that sexualise minors, so nothing is taken for granted: a mature title is listed only
 * when its tags say the cast is grown up and nothing about it says otherwise. One that leaves this
 * open stays out, whatever the reader's setting. That keeps harmless titles out too, on purpose.
 */

/** What is read of a title to settle how mature it is and how old its cast is. */
export interface AgeSigns {
  isAdult: boolean | null;
  genres: string[] | null;
  title: { romaji: string | null; english: string | null; native?: string | null } | null;
  synonyms?: (string | null)[] | null;
  description: string | null;
  tags?: ({ name: string; rank: number | null } | null)[] | null;
}

export function maturityOf({ isAdult, genres }: Pick<AgeSigns, 'isAdult' | 'genres'>): Maturity {
  if (isAdult || genres?.includes('Hentai')) return 'explicit';
  return genres?.includes('Ecchi') ? 'suggestive' : 'general';
}

/** The word a mature title is marked with, the same wherever it shows. */
export const MATURE_WORD: Record<MatureLevel, string> = { suggestive: 'Suggestive', explicit: '18+' };

/** Whether a reader who chose `level` (nothing: general titles only) is shown a title this mature. */
export const shows = (level: MatureLevel | undefined, maturity: Maturity) => maturity === 'general' || level === 'explicit' || level === maturity;

/** Tags that speak for the whole cast. One that fits a single character (MILF, Office Lady) proves nothing about the others. */
const GROWN_UP = new Set(['Primarily Adult Cast', 'College', 'Office']);
/** AniList's readers vote on how well a tag fits, out of 100. Below this they do not agree that it does. */
const AGREED = 50;
/** One of these is enough to keep a title out, however few readers voted for it. */
const YOUNG = new Set(['Primarily Teen Cast', 'Primarily Child Cast', 'School', 'Boarding School', 'Kids', 'Age Regression']);
/** Words in a title's names or summary that put someone under age in it. */
const YOUNG_WORDS = new RegExp(
  [
    String.raw`\b(?:high|middle|junior[- ]high|elementary|primary|secondary|grade|prep|cram|boarding)[- ]?school`,
    String.raw`\bschool[- ]?(?:girl|boy|kid|uniform|days)|\b(?:student council|homeroom|csat|entrance exam)`,
    String.raw`\b(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)[- ]grade`,
    String.raw`\b(?:teen|adolescen|pubert|pubescen|under[- ]?age|loli|shota|jailbait|minors\b|jk\b)`,
    String.raw`\b(?:young|younger|little|small)[- ](?:boy|girl)s?\b|\b(?:child(?:ren)?|kids?|toddlers?|infants?)\b`,
    String.raw`\b(?:[1-9]|1[0-7]|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)[- ]years?[- ]old\b|\baged? (?:of )?(?:[1-9]|1[0-7])\b`,
    '女子高生|高校生|女子校生|中学生|小学生|ロリ(?!ー|ポ)|ショタ|幼女|고등학생|여고생|중학생|초등학생',
  ].join('|'),
  'i',
);

/** True when a title's own record says its cast is grown up, and nothing in it says otherwise. */
export function castIsAdult(media: AgeSigns): boolean {
  const tags = (media.tags ?? []).filter((tag) => tag !== null);
  const tagged = (name: string) => tags.some((tag) => tag.name === name);
  if (!tags.some((tag) => GROWN_UP.has(tag.name) && (tag.rank ?? 0) >= AGREED)) return false;
  // A school club is a college's only when the title is set in one.
  if (tags.some((tag) => YOUNG.has(tag.name)) || (tagged('School Club') && !tagged('College'))) return false;
  const words = [media.title?.english, media.title?.romaji, media.title?.native, ...(media.synonyms ?? []), media.description];
  return !words.some((text) => text && YOUNG_WORDS.test(text));
}

/** The tags other catalogues (MangaBaka, MangaDex) give someone under age, or that leave open whether someone is. They know many that AniList does not. */
const YOUNG_TAGS =
  /\b(?:loli|shota|teen|underage|statutory|pedophil|grooming|(?:age|mental) (?:regression|progression|transformation)|old to young|young to old|child to adult|adoptive (?:child|father|mother) turned lover|step(?:father|mother)-step(?:son|daughter)|(?:grand)?(?:son|daughter) incest|(?:high|middle|elementary|boarding|cram|catholic|all[- ]boys|all[- ]girls) school|school (?:girl|boy|uniform|intercourse|trip|prince|idols|nurse-student)|student council|student-(?:adult|teacher|school|tutor)|childlike|child (?:fe)?male|child (?:protagonist|cast|bride|prostitute|pornography|rape|sexual|abuse|soldier|assassin)|child-(?:child|guardian)|young (?:fe)?male lead|young protagonist|younger than they look|puberty)/i;

/** True when another catalogue's tags put someone under age in a title. */
export const taggedYoung = (tags: string[]) => tags.some((tag) => YOUNG_TAGS.test(tag));

/** True when MangaBaka's tags set a title in a school and name no college, which leaves open how old its students are. (MangaDex has no tag for a college, so its "School Life" settles nothing.) */
export const setInSchool = (tags: string[]) => tags.some((tag) => /\b(?:school|student)s?\b/i.test(tag)) && !tags.some((tag) => /\b(?:college|university|post-graduate)\b/i.test(tag));
