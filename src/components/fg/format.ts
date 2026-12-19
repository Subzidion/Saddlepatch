import { guide } from '../../guide/data';

// Plate numbers are plain integers in the data; printed with at least three
// digits: 12 -> "012", 1234 -> "1234". Guide position: "012 / 034".
export const plateNo = (n: number) => String(n).padStart(3, '0');
export const guidePosition = (n: number) => `${plateNo(n)} / ${plateNo(guide.length)}`;

// The masthead's edition line.
export const EDITION = { volume: 'I', year: 2026 };
