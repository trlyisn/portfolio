import { supabase } from '../content/supabase.ts';

const SIZE = 32;

/** Ask our server for a site's icon and shrink it to a small inline PNG (data: URL). */
export async function fetchIcon(pageUrl: string): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('not signed in');
  const r = await fetch(`/api/favicon?url=${encodeURIComponent(pageUrl)}`, { headers: { authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error((await r.text()) || `http ${r.status}`);
  const src = URL.createObjectURL(await r.blob());
  try {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => {
      throw new Error('icon could not be decoded');
    });
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const g = canvas.getContext('2d');
    if (!g) throw new Error('canvas unavailable');
    const w = img.naturalWidth || SIZE;
    const h = img.naturalHeight || SIZE;
    const k = SIZE / Math.max(w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (SIZE - w * k) / 2, (SIZE - h * k) / 2, w * k, h * k);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(src);
  }
}
