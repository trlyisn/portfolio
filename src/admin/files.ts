import { PRIVATE_BUCKET, PUBLIC_BUCKET, supabase } from '../content/supabase.ts';
import type { FileItem, Visibility } from '../content/types.ts';

const bucketFor = (v: Visibility) => (v === 'private' ? PRIVATE_BUCKET : PUBLIC_BUCKET);

function safeName(name: string): string {
  return name.replace(/[^\w.\-]+/g, '_').slice(0, 120) || 'file';
}

/** Upload into the bucket matching the item's visibility. Returns the storage fields for a FileItem. */
export async function uploadFile(file: File, visibility: Visibility): Promise<Pick<FileItem, 'bucket' | 'path' | 'size' | 'name'>> {
  const bucket = bucketFor(visibility);
  const path = `${crypto.randomUUID().slice(0, 8)}/${safeName(file.name)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
  if (error) throw new Error(error.message);
  return { bucket, path, size: file.size, name: file.name };
}

export async function deleteObject(item: Pick<FileItem, 'bucket' | 'path'>): Promise<void> {
  if (!item.bucket || !item.path) return;
  await supabase.storage.from(item.bucket).remove([item.path]);
}

/** Make the stored object live in the bucket its visibility calls for. */
export async function syncBucket(item: FileItem): Promise<FileItem> {
  if (!item.path || !item.bucket) return item;
  const want = bucketFor(item.visibility);
  if (item.bucket === want) return item;
  const { error } = await supabase.storage.from(item.bucket).move(item.path, item.path, { destinationBucket: want });
  if (error) throw new Error(`moving file: ${error.message}`);
  return { ...item, bucket: want };
}
