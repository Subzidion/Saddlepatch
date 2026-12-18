import type { ReactNode } from 'react';

// design/components/Ribbon. Gold for counts (at most one in view), sound for
// family names.
export function Ribbon({ children, tone = 'gold' }: { children: ReactNode; tone?: 'gold' | 'sound' }) {
  return <span className={tone === 'sound' ? 'fg-ribbon fg-ribbon--sound' : 'fg-ribbon'}>{children}</span>;
}
