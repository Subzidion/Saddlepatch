// Rules for the public note field (PLAN.md safety rules 1 and 2).

export const NOTE_MAX_GRAPHEMES = 300;

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

export function graphemeCount(text: string): number {
  let n = 0;
  for (const _ of segmenter.segment(text)) n++;
  return n;
}

// A run of 8 or more digits, allowing spaces and dashes between them, looks
// like a card's serial number or security code.
const LONG_DIGIT_RUN = /\d(?:[\s-]*\d){7,}/;

export function looksLikeCardNumber(text: string): boolean {
  return LONG_DIGIT_RUN.test(text);
}

// The reason a note can't be saved, or undefined if it's fine.
export function noteProblem(text: string): string | undefined {
  if (looksLikeCardNumber(text)) {
    return 'Notes are public, so they can’t contain a long run of digits. It could be a card’s serial number or security code, which would let someone use or reload the card.';
  }
  const n = graphemeCount(text);
  if (n > NOTE_MAX_GRAPHEMES) return `Notes are limited to ${NOTE_MAX_GRAPHEMES} characters (this one has ${n}).`;
  return undefined;
}
