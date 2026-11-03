import RNFS from 'react-native-fs';

const IMAGE_DIR = `${RNFS.DocumentDirectoryPath}/images`;

async function ensureDir(): Promise<void> {
  const exists = await RNFS.exists(IMAGE_DIR);
  if (!exists) await RNFS.mkdir(IMAGE_DIR);
}

// Copies an image from any URI into the app's Documents/images folder.
// Returns the persistent file:// path.
export async function saveImageLocally(sourceUri: string): Promise<string> {
  await ensureDir();
  const ext = sourceUri.split('.').pop()?.split('?')[0] ?? 'jpg';
  const filename = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const destPath = `${IMAGE_DIR}/${filename}`;

  const cleanSource = sourceUri.startsWith('file://')
    ? sourceUri.slice(7)
    : sourceUri;

  await RNFS.copyFile(cleanSource, destPath);
  return `file://${destPath}`;
}

// Deletes a locally stored image. Silently ignores missing files.
export async function deleteImageLocally(uri: string): Promise<void> {
  if (!uri.startsWith('file://')) return;
  const path = uri.slice(7);
  const exists = await RNFS.exists(path);
  if (exists) await RNFS.unlink(path);
}

// Returns true if the URI still needs to be copied (i.e., it's a temp/picker URI)
export function isTemporaryUri(uri: string): boolean {
  if (!uri) return false;
  // Already saved into our Documents/images dir
  if (uri.includes('/images/img_')) return false;
  return true;
}

// Compat shim — old code called uploadImage / isRemoteUri
export const uploadImage = saveImageLocally;
export function isRemoteUri(uri: string): boolean {
  return false;
}
