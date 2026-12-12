/**
 * Extrae el ID de archivo de distintos formatos de enlace de Google Drive.
 */
export function extractDriveFileId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Formato: https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) return fileMatch[1];

  // Formato: https://drive.google.com/open?id=FILE_ID o uc?id=FILE_ID o thumbnail?id=FILE_ID
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];

  // Formato: https://lh3.googleusercontent.com/d/FILE_ID
  const lh3Match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (lh3Match?.[1]) return lh3Match[1];

  return null;
}

/**
 * Convierte enlaces de Google Drive en URLs directas de imagen rápidas y confiables.
 * Si no es un enlace de Drive, devuelve la URL original sin cambios.
 */
export function normalizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';

  const driveId = extractDriveFileId(trimmed);
  if (driveId) {
    return `https://lh3.googleusercontent.com/d/${driveId}=w1000`;
  }

  return trimmed;
}

/**
 * URL alternativa en caso de que lh3.googleusercontent.com falle para algún archivo de Drive.
 */
export function getFallbackImageUrl(url: string): string | null {
  const driveId = extractDriveFileId(url);
  if (!driveId) return null;
  return `https://drive.google.com/thumbnail?id=${driveId}&sz=w1000`;
}

/**
 * Comprime la captura de pantalla del comprobante en el navegador (máx ~1400px, JPEG)
 * para que la subida a Google Apps Script / Drive sea rápida incluso desde datos móviles.
 */
export async function compressReceiptImage(
  file: File,
  maxDimension = 1400,
  quality = 0.82
): Promise<{ base64: string; mimeType: string; fileName: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const base64 = dataUrl.split(',')[1] || '';
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'comprobante';

        resolve({
          base64,
          mimeType,
          fileName: `${baseName}.jpg`,
        });
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}
