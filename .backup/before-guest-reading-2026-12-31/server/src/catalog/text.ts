/**
 * AniList descriptions arrive as loose HTML with its own markdown on top. The catalogue shows plain
 * text only, so everything that is not prose is taken out here, on the server.
 */

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
  rsquo: '\u2019',
  lsquo: '\u2018',
  rdquo: '\u201d',
  ldquo: '\u201c',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, body: string) => {
    if (body.startsWith('#')) {
      const code = body[1]?.toLowerCase() === 'x' ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    return ENTITIES[body.toLowerCase()] ?? whole;
  });
}

/** The description as plain paragraphs separated by one blank line, or null when nothing is left. */
export function toPlainText(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let text = raw
    // Spoiler blocks are hidden at the source until clicked; here they are simply left out.
    .replace(/~!([\s\S]*?)!~/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '');
  text = decodeEntities(text)
    // Whatever looked like a tag after decoding is removed too, so no markup can survive.
    .replace(/<[^>]*>/g, '')
    // Credits and editor's notes are about the text, not the story.
    .replace(/^\s*\(?\s*(source|note|notes)\s*:.*$/gim, '')
    .replace(/\(\s*source\s*:[^)]*\)/gi, '')
    // Markdown emphasis and links.
    .replace(/\[([^\]]+)\]\((?:[^)]*)\)/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,!?;:]|$)/g, '$1$2');

  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return paragraphs.length > 0 ? paragraphs.join('\n\n') : null;
}

/** A summary short enough for a list: cut at a sentence or word end, never mid-word. */
export function shorten(text: string | null, limit: number): string | null {
  if (!text) return null;
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= limit) return flat;
  const head = flat.slice(0, limit);
  const sentenceEnd = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (sentenceEnd > limit * 0.6) return head.slice(0, sentenceEnd + 1);
  const wordEnd = head.lastIndexOf(' ');
  return `${head.slice(0, wordEnd > 0 ? wordEnd : limit).replace(/[,;:\u2014-]+$/, '')}\u2026`;
}
