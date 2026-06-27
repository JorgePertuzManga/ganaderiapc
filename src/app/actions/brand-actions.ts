'use server';

import cloudinary from '@/lib/cloudinary';

/**
 * Sube una imagen de marquilla a Cloudinary de forma segura desde el servidor.
 */
export async function uploadBrandImage(base64Image: string, empresaId: string, initials: string) {
  try {
    const uploadResponse = await cloudinary.uploader.upload(base64Image, {
      folder: `ganaderia_pc/brands/${empresaId}`,
      public_id: `brand_${initials}_${Date.now()}`,
      overwrite: true,
      invalidate: true,
      resource_type: 'image',
    });

    return {
      success: true,
      url: uploadResponse.secure_url,
    };
  } catch (error) {
    console.error('Error uploading brand image to Cloudinary:', error);
    return {
      success: false,
      error: 'Error al subir la imagen del hierro a la nube.',
    };
  }
}
