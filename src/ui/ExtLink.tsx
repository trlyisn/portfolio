import type { ReactNode } from 'react';
import { isExternal, safeUrl } from './util.ts';

/** Link that sanitises its URL and opens external targets without leaking referrer or opener. */
export function ExtLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const url = safeUrl(href);
  return (
    <a className={className} href={url} {...(isExternal(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}
