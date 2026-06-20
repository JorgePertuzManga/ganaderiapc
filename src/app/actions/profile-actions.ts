
'use server';

import cloudinary from '@/lib/cloudinary';

/**
 * Sube una imagen a Cloudinary de forma segura desde el servidor.
 * La imagen se guarda en una carpeta específica y no es pública por defecto si se desea.
 */
export async function uploadProfilePicture(base64Image: string, userId: string) {
  try {
    const uploadResponse = await cloudinary.uploader.upload(base64Image, {
      folder: 'ganaderia_pc/profiles',
      public_id: `profile_${userId}`,
      overwrite: true,
      invalidate: true,
      resource_type: 'image',
    });

    return {
      success: true,
      url: uploadResponse.secure_url,
    };
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    return {
      success: false,
      error: 'Error al subir la imagen a la nube.',
    };
  }
}
