import { useEffect, useState } from 'react';
import type { FileItem, FilesTile as T } from '../content/types.ts';
import { useVisible } from '../content/ContentContext.tsx';
import { PRIVATE_BUCKET, publicFileUrl, supabase } from '../content/supabase.ts';
import { formatBytes, safeUrl } from '../ui/util.ts';
import { AddItem, ItemShell } from '../admin/ItemShell.tsx';

/** Public files get a stable same-origin URL; private ones a short-lived signed URL (admins only). */
function useFileHref(f: FileItem): string | undefined {
  const [signed, setSigned] = useState<string>();
  const isPrivate = f.bucket === PRIVATE_BUCKET && !!f.path;
  useEffect(() => {
    if (!isPrivate) return;
    let alive = true;
    supabase.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrl(f.path!, 600)
      .then(({ data }) => {
        // Built from the client URL, so it already points at our /api origin.
        if (alive && data) setSigned(data.signedUrl);
      });
    return () => {
      alive = false;
    };
  }, [isPrivate, f.path]);
  if (f.url) return safeUrl(f.url);
  if (isPrivate) return signed;
  if (f.path) return publicFileUrl(f.path);
  return undefined;
}

function FileRow({ f }: { f: FileItem }) {
  const href = useFileHref(f);
  return (
    <span className="file-row">
      <span>
        <span className="dim">{f.visibility === 'private' ? '-rw------- ' : '-rw-r--r-- '}</span>
        {href ? (
          <a href={href} download={f.name}>
            {f.name || '(unnamed)'}
          </a>
        ) : (
          <span className="dim">{f.name || '(no file yet)'}</span>
        )}
      </span>
      <span className="dim num">{formatBytes(f.size)}</span>
    </span>
  );
}

export function FilesTile({ tile }: { tile: T }) {
  const visible = useVisible();
  return (
    <>
      <ul className="files">
        {visible(tile.data.items).map((f) => (
          <ItemShell key={f.id} tile={tile} item={f}>
            <FileRow f={f} />
          </ItemShell>
        ))}
      </ul>
      <AddItem tile={tile} />
    </>
  );
}
