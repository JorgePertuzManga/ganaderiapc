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

/**
 * Elimina fotos de un animal de Cloudinary de forma masiva.
 * Procesa un array de URLs, extrae el public_id y destruye el recurso.
 */
export async function deleteAnimalPhotos(urls: string[]) {
  if (!urls || urls.length === 0) return { success: true };

  try {
    const deletePromises = urls.map((url) => {
      // Extraer el public_id de la URL de Cloudinary
      // Ejemplo: https://res.cloudinary.com/demo/image/upload/v1234/folder/id.webp
      const parts = url.split('/upload/');
      if (parts.length < 2) return Promise.resolve();

      const pathAfterUpload = parts[1]; // "v1234/folder/id.webp"
      const pathParts = pathAfterUpload.split('/');
      
      // Quitar el fragmento de la versión (ej: v12345678) si existe
      if (pathParts[0].startsWith('v')) {
        pathParts.shift();
      }

      const publicIdWithExt = pathParts.join('/'); // "folder/id.webp"
      const publicId = publicIdWithExt.split('.')[0]; // "folder/id"

      return cloudinary.uploader.destroy(publicId);
    });

    await Promise.all(deletePromises);
    
    return {
      success: true,
    };
  } catch (error) {
    console.error('Error deleting photos from Cloudinary:', error);
    return {
      success: false,
      error: 'No se pudieron eliminar algunas imágenes de la nube.',
    };
  }
}
