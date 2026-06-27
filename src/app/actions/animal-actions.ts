
'use server';

import cloudinary from '@/lib/cloudinary';

/**
 * Sube una foto de animal a Cloudinary de forma segura.
 * Las fotos se organizan por empresa y animal.
 */
export async function uploadAnimalPhoto(
  base64Image: string, 
  empresaId: string, 
  consecutivo: number,
  index: number
) {
  try {
    const uploadResponse = await cloudinary.uploader.upload(base64Image, {
      folder: `ganaderia_pc/animals/${empresaId}/animal_${consecutivo}`,
      public_id: `photo_${index}_${Date.now()}`,
      overwrite: true,
      invalidate: true,
      resource_type: 'image',
    });

    return {
      success: true,
      url: uploadResponse.secure_url,
    };
  } catch (error) {
    console.error('Error uploading animal photo to Cloudinary:', error);
    return {
      success: false,
      error: 'Error al procesar la imagen en la nube.',
    };
  }
}
