import JSZip from 'jszip';
import type { ExpoProjectBundle } from './types';

/**
 * Packs all files from an ExpoProjectBundle into a downloadable ZIP file.
 */
export async function downloadExpoProjectZip(bundle: ExpoProjectBundle): Promise<void> {
  const zip = new JSZip();

  // Root folder named after the slug
  const rootFolder = zip.folder(bundle.slug) || zip;

  bundle.files.forEach((file) => {
    rootFolder.file(file.path, file.content);
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${bundle.slug}-expo-app.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
