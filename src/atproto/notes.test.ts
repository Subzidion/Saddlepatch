import { describe, expect, it } from 'vitest';
import { graphemeCount, looksLikeCardNumber, noteProblem } from './notes';

describe('looksLikeCardNumber', () => {
  it.each([
    '12345678',
    'serial 1234 5678 9012',
    '1234-5678',
    'code: 12 34 56 78',
    '0001234567890123',
  ])('rejects %j', (text) => expect(looksLikeCardNumber(text)).toBe(true));

  it.each(['Found at Westlake in 2019', 'Bought 3 at the 2026 launch', '1234567', 'plate 012, 2 copies', ''])(
    'allows %j',
    (text) => expect(looksLikeCardNumber(text)).toBe(false),
  );
});

describe('noteProblem', () => {
  it('explains a rejected card number', () => {
    expect(noteProblem('my card 1234 5678 9012 3456')).toMatch(/serial number/);
  });

  it('counts graphemes, not code units', () => {
    expect(graphemeCount('é👍🏽')).toBe(2);
    expect(noteProblem('👍🏽'.repeat(300))).toBeUndefined();
    expect(noteProblem('a'.repeat(301))).toMatch(/300/);
  });
});
