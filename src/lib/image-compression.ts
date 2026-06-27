
/**
 * Utilidad para comprimir y transformar imágenes en el cliente antes de subirlas.
 * Soporta archivos de hasta 25MB y los convierte a WebP optimizado.
 */

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'image/webp' | 'image/jpeg';
}

export async function compressImage(
  file: File, 
  options: CompressionOptions = {}
): Promise<string> {
  const {
    maxWidth = Number(process.env.NEXT_PUBLIC_IMAGE_MAX_WIDTH) || 900,
    maxHeight = Number(process.env.NEXT_PUBLIC_IMAGE_MAX_HEIGHT) || 900,
    quality = (Number(process.env.NEXT_PUBLIC_IMAGE_WEBP_QUALITY) || 80) / 100,
    format = 'image/webp'
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Mantener relación de aspecto y redimensionar si es necesario
        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo obtener el contexto del canvas'));
          return;
        }

        // Dibujar imagen redimensionada
        ctx.drawImage(img, 0, 0, width, height);

        // Exportar a base64 (Data URI)
        const compressedBase64 = canvas.toDataURL(format, quality);
        resolve(compressedBase64);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}
