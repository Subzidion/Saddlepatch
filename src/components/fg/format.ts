import { guide } from '../../guide/data';

// Plate numbers as printed: "012". Guide position: "0012 / 0034".
export const plateNo = (n: number) => String(n).padStart(3, '0');
export const guidePosition = (n: number) =>
  `${String(n).padStart(4, '0')} / ${String(guide.length).padStart(4, '0')}`;

// The masthead's edition line.
export const EDITION = { volume: 'I', year: 2026 };
