/** Allow only http(s), mailto and same-site relative URLs. Anything else becomes "#". */
export function safeUrl(url: string): string {
  const u = url.trim();
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  try {
    const parsed = new URL(u);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') return parsed.href;
  } catch {
    /* fall through */
  }
  return '#';
}

/** Only small inline PNGs pass; anything else is dropped. */
export function safeIcon(icon: string | undefined): string | undefined {
  return icon && icon.length < 20000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(icon) ? icon : undefined;
}

export function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n}B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)}K`;
  return `${(n / 1024 ** 2).toFixed(1)}M`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().slice(0, 10);
}

export function formatUptime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${d}d ${hh}:${mm}:${ss}`;
}
