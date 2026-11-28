import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import type { UrlOptions } from 'cloudinary';
import { envConfig } from '../../config/envs';
import { LoggerService } from './logger.service';

@Injectable()
export class ImagenService {
  constructor(private readonly loggerService: LoggerService) {
    cloudinary.config({
      cloud_name: envConfig.CLOUDINARY_CLOUD_NAME,
      api_key: envConfig.CLOUDINARY_API_KEY,
      api_secret: envConfig.CLOUDINARY_API_SECRET,
    });
  }

  async uploadImage(
    file: Express.Multer.File,
    id: string,
    folder: string,
  ): Promise<{ url: string }> {
    return new Promise((resolve, reject) => {
      // Timeout de 10 segundos para upload
      const timeout = setTimeout(() => {
        reject(new Error('Timeout subiendo imagen a Cloudinary'));
      }, 10000);

      const upload = cloudinary.uploader.upload_stream(
        {
          folder: folder,
          public_id: id,
          resource_type: 'auto',
        },
        (error, result) => {
          clearTimeout(timeout);
          if (error) {
            reject(new Error(error.message));
          } else {
            resolve({ url: result?.secure_url || '' });
          }
        },
      );

      upload.end(file.buffer);
    });
  }

  async uploadImageFromUrl(
    imageUrl: string,
    id: string,
    folder: string,
  ): Promise<{ url: string }> {
    try {
      const uploadResult = await cloudinary.uploader.upload(imageUrl, {
        folder: folder,
        public_id: id,
        resource_type: 'auto',
        // Optimizaciones automáticas
        fetch_format: 'auto',
        quality: 'auto',
        // Transformaciones opcionales
        transformation: [
          { width: 800, height: 600, crop: 'limit' }, // Limitar tamaño máximo
          { quality: 'auto:good' }, // Calidad automática optimizada
        ],
      });

      return { url: uploadResult.secure_url };
    } catch (error) {
      this.loggerService.imageError('Error al subir imagen desde URL', error, {
        imageUrl,
        id,
        folder,
      });
      throw new Error(
        `Error al subir imagen desde URL: ${(error as Error).message}`,
      );
    }
  }

  async deleteImage(id: string, folder: string): Promise<void> {
    try {
      // Agregar timeout de 5 segundos para la operación de eliminación
      const deletePromise = cloudinary.uploader.destroy(`${folder}/${id}`);
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error('Timeout eliminando imagen de Cloudinary')),
          5000,
        ),
      );

      await Promise.race([deletePromise, timeoutPromise]);
      console.log(
        `✅ Imagen ${folder}/${id} eliminada correctamente de Cloudinary`,
      );
    } catch (error) {
      this.loggerService.imageError('Error al eliminar imagen', error, {
        id,
        folder,
      });
      // Re-throw el error para que el código que llama pueda manejarlo
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  // Método para generar URLs optimizadas
  getOptimizedUrl(publicId: string, options?: UrlOptions): string {
    return cloudinary.url(publicId, {
      fetch_format: 'auto',
      quality: 'auto',
      ...options,
    });
  }

  // Método para generar URLs con transformaciones específicas
  getTransformedUrl(
    publicId: string,
    width?: number,
    height?: number,
    crop = 'limit',
  ): string {
    return cloudinary.url(publicId, {
      fetch_format: 'auto',
      quality: 'auto',
      width,
      height,
      crop,
    });
  }
}
