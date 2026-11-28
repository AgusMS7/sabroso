import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, FindOptionsWhere } from 'typeorm';
import { ArticuloInsumo } from '../../domain/entities/articulo-insumo.entity';
import {
  CreateArticuloInsumoDto,
  UpdateArticuloInsumoDto,
} from '../../domain/dtos/articulo-insumo/articulo-insumo.dto';
import { SerializerArticuloInsumoDto } from '../../domain/dtos/articulo-insumo/articulo-insumo-serializer.dto';
import { BaseService } from 'src/common/bases/base.service';
import { RubroArticuloService } from '../rubro-articulo/rubro-articulo.service';
import { UnidadMedidaService } from '../unidad-medida/unidad-medida.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { ImagenService } from 'src/common/services/imagen.service';
import { Promocion } from 'src/domain/entities/promocion.entity';
import { PromocionDetalle } from 'src/domain/entities/promocion-detalle.entity';

interface RankingInsumoVendibleRaw {
  id: string;
  denominacion: string;
  precioCompra: string;
  cantidadVendida: string;
  ventaTotal: string;
  costoTotal: string;
}

interface RawManufacturadoId {
  id: string;
}

@Injectable()
export class ArticuloInsumoService extends BaseService<
  ArticuloInsumo,
  CreateArticuloInsumoDto,
  UpdateArticuloInsumoDto
> {
  private readonly CLOUDINARY_FOLDER = 'insumos';

  constructor(
    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,

    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,
    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,
    @InjectRepository(Promocion)
    private readonly promocionRepository: Repository<Promocion>,
    @InjectRepository(PromocionDetalle)
    private readonly promocionDetalleRepository: Repository<PromocionDetalle>,

    private readonly rubroArticuloService: RubroArticuloService,
    private readonly unidadMedidaService: UnidadMedidaService,
    private readonly imagenService: ImagenService,
  ) {
    super(articuloInsumoRepository);
  }

  async listInsumosVendiblesCapacityBySucursal(sucursalId: string) {
    try {
      const insumos = await this.articuloInsumoRepository.find({
        where: {
          deletedAt: IsNull(),
          idSucursal: sucursalId,
          esParaElaborar: false,
        },
        relations: ['unidadMedida'],
      });
      const items = insumos.map((i) => {
        const stockActual = Number(i.stockActual) || 0;
        const stockMinimo = Number(i.stockMinimo) || 0;
        const stockMaximo =
          i.stockMaximo != null ? Number(i.stockMaximo) : null;
        const esCritico = stockActual <= stockMinimo;
        return {
          id: i.id,
          denominacion: i.denominacion,
          stockActual,
          stockMinimo,
          stockMaximo,
          unidadMedida: i.unidadMedida?.denominacion || '',
          esCritico,
        };
      });
      const total = items.length;
      const criticos = items.filter((i) => i.esCritico).length;
      return {
        total,
        criticos,
        porcentajeCriticos:
          total > 0 ? Number(((criticos / total) * 100).toFixed(2)) : 0,
        items,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Ranking de insumos vendibles (no para elaborar) por cantidad vendida en pedidos
  async rankingInsumosVendiblesBySucursal(
    sucursalId: string,
    desde?: Date,
    hasta?: Date,
  ) {
    try {
      const desdeDate = desde ? new Date(desde) : new Date(0);
      desdeDate.setHours(0, 0, 0, 0);
      const hastaDate = hasta ? new Date(hasta) : new Date();
      hastaDate.setHours(23, 59, 59, 999);

      const rows = await this.articuloInsumoRepository
        .createQueryBuilder('ai')
        .select('ai.id', 'id')
        .addSelect('ai.denominacion', 'denominacion')
        .addSelect('ai.precio_compra', 'precioCompra')
        .addSelect('COALESCE(SUM(dp.cantidad),0)', 'cantidadVendida')
        .addSelect('COALESCE(SUM(dp.subtotal),0)', 'ventaTotal')
        // costoTotal = suma de cantidades * precio_compra (precioCompra es por unidad del insumo vendible)
        .addSelect(
          'COALESCE(SUM(dp.cantidad) * ai.precio_compra,0)',
          'costoTotal',
        )
        .leftJoin('detalle_pedido', 'dp', 'dp.id_articulo_insumo = ai.id')
        .leftJoin('pedido', 'p', 'p.id = dp.id_pedido')
        .where('ai.deleted_at IS NULL')
        .andWhere('ai.es_para_elaborar = false')
        // Filtrar por sucursal del pedido, no necesariamente la del insumo (caso de catálogo compartido)
        .andWhere('p.id_sucursal = :sucursalId', { sucursalId })
        .andWhere('p.created_at BETWEEN :desde AND :hasta', {
          desde: desdeDate,
          hasta: hastaDate,
        })
        .groupBy('ai.id, ai.denominacion, ai.precio_compra')
        .orderBy('"cantidadVendida"', 'DESC')
        .getRawMany<RankingInsumoVendibleRaw>();
      console.log('[RankingInsumosVendibles] rows crudos:', rows);

      return rows.map((r) => {
        const cantidadVendida = Number(r.cantidadVendida) || 0;
        const ventaTotal = Number(r.ventaTotal) || 0;
        const costoTotal = Number(r.costoTotal) || 0;
        const ganancia = Number((ventaTotal - costoTotal).toFixed(2));
        return {
          id: r.id,
          denominacion: r.denominacion,
          precioCompra: Number(r.precioCompra) || 0,
          cantidadVendida,
          ventaTotal,
          costoTotal,
          ganancia,
        };
      });
    } catch (error) {
      console.error('Error rankingInsumosVendiblesBySucursal:', error);
      return [];
    }
  }

  /**
   * Método helper privado para manejar imágenes (archivo o URL)
   * @param entity Entidad ArticuloInsumo
   * @param imagen Archivo de imagen opcional
   * @param imageUrl URL de imagen opcional
   * @returns URL final de la imagen o null
   */
  // Método helper privado para manejar imágenes (archivo o URL) - igual que artículos manufacturados
  private async handleImageUpload(
    entity: ArticuloInsumo,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<string | null> {
    if (imagen) {
      const cloudinaryResponse = await this.imagenService.uploadImage(
        imagen,
        entity.id,
        this.CLOUDINARY_FOLDER,
      );
      return cloudinaryResponse.url;
    } else if (imageUrl && imageUrl.trim() !== '') {
      return imageUrl;
    }
    return null;
  }

  /**
   * Crea un nuevo artículo insumo con imagen (soporta archivo o URL)
   * @param dto Datos del artículo insumo
   * @param imagen Archivo de imagen opcional
   * @param imageUrl URL de imagen opcional
   * @returns Artículo insumo creado
   */
  // Método helper privado para validar y obtener RubroArticulo
  private async validateAndGetRubroArticulo(rubroArticuloId: string) {
    const rubroArticulo = await this.rubroArticuloService.findOne(
      rubroArticuloId.toString(),
    );
    if (!rubroArticulo) {
      throw new NotFoundException(
        `RubroArticulo con ID ${rubroArticuloId} no encontrado`,
      );
    }
    return rubroArticulo;
  }

  // Método helper privado para validar y obtener UnidadMedida
  private async validateAndGetUnidadMedida(unidadMedidaId: string) {
    const unidadMedida = await this.unidadMedidaService.findOne(
      unidadMedidaId.toString(),
    );
    if (!unidadMedida) {
      throw new NotFoundException(
        `UnidadMedida con ID ${unidadMedidaId} no encontrada`,
      );
    }
    return unidadMedida;
  }

  // Método unificado para creación (igual que artículos manufacturados)
  async createUnificado(
    dto: CreateArticuloInsumoDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloInsumoDto> {
    try {
      // Validar y obtener relaciones
      const rubroArticulo = await this.validateAndGetRubroArticulo(
        dto.rubroArticuloId,
      );
      const unidadMedida = await this.validateAndGetUnidadMedida(
        dto.unidadMedidaId,
      );

      // Crear el artículo insumo
      const articuloInsumo = this.articuloInsumoRepository.create({
        denominacion: dto.denominacion,
        precioCompra: dto.precioCompra,
        stockActual: dto.stockActual,
        stockMinimo: dto.stockMinimo,
        stockMaximo: dto.stockMaximo,
        esParaElaborar: dto.esParaElaborar || false,
        precioVenta: dto.precioVenta, // Solo para insumos vendibles
        idSucursal: dto.idSucursal, // Asignar sucursal
        unidadMedida,
        rubroArticulo,
        urlImagen: null,
      });

      let savedEntity =
        await this.articuloInsumoRepository.save(articuloInsumo);

      // Subir imagen a Cloudinary y guardar la URL
      const finalImageUrl = await this.handleImageUpload(
        savedEntity,
        imagen,
        imageUrl,
      );
      if (finalImageUrl) {
        savedEntity.urlImagen = finalImageUrl;
        savedEntity = await this.articuloInsumoRepository.save(savedEntity);
      }

      // Retornar el DTO serializado
      const finalEntity = await this.articuloInsumoRepository.findOne({
        where: { id: savedEntity.id },
        relations: ['rubroArticulo', 'unidadMedida'],
      });

      if (!finalEntity) {
        throw new NotFoundException(
          'No se pudo cargar el artículo insumo recién creado',
        );
      }

      return this.mapEntityToDto(finalEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Método de compatibilidad
  async saveWithImageOrUrl(
    dto: CreateArticuloInsumoDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloInsumoDto> {
    return this.createUnificado(dto, imagen, imageUrl);
  }

  /**
   * Crea un nuevo artículo insumo con imagen (método de compatibilidad)
   * @param dto Datos del artículo insumo
   * @param imagen Archivo de imagen
   * @returns Artículo insumo creado
   */
  async saveWithImage(
    dto: CreateArticuloInsumoDto,
    imagen?: Express.Multer.File,
  ): Promise<SerializerArticuloInsumoDto> {
    return this.saveWithImageOrUrl(dto, imagen);
  }

  /**
   * Actualiza solo la imagen de un artículo insumo
   * @param id ID del artículo insumo
   * @param imagen Archivo de imagen opcional
   * @param imageUrl URL de imagen opcional
   * @returns Artículo insumo actualizado
   */
  async updateImage(
    id: string,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloInsumoDto> {
    try {
      const articuloInsumo = await this.findOne(id);

      if (imagen) {
        // Si ya tenía una imagen, eliminar la anterior
        if (articuloInsumo.urlImagen) {
          try {
            await this.imagenService.deleteImage(
              articuloInsumo.id,
              this.CLOUDINARY_FOLDER,
            );
          } catch (error) {
            console.warn(
              `No se pudo eliminar la imagen anterior de Cloudinary: ${(error as Error).message}`,
            );
          }
        }
        const cloudinaryResponse = await this.imagenService.uploadImage(
          imagen,
          articuloInsumo.id,
          this.CLOUDINARY_FOLDER,
        );
        articuloInsumo.urlImagen = cloudinaryResponse.url;
      } else if (imageUrl !== undefined) {
        if (imageUrl && imageUrl.trim() !== '') {
          articuloInsumo.urlImagen = imageUrl;
        } else {
          articuloInsumo.urlImagen = null;
        }
      }

      await this.articuloInsumoRepository.save(articuloInsumo);

      return this.mapEntityToDto(articuloInsumo);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza un artículo insumo existente
   * @param id ID del artículo insumo
   * @param dto Datos a actualizar
   * @param imagen Archivo de imagen (opcional)
   * @returns Artículo insumo actualizado
   */
  async updateWithImage(
    id: string,
    dto: UpdateArticuloInsumoDto,
    imagen?: Express.Multer.File,
  ): Promise<SerializerArticuloInsumoDto> {
    try {
      const articuloInsumo = await this.findOne(id);

      // Guardar costo previo para comparar después
      const costoPrevio = articuloInsumo.precioCompra;

      // Actualizar relaciones si cambiaron
      if (dto.rubroArticuloId) {
        const rubroArticulo = await this.rubroArticuloService.findOne(
          dto.rubroArticuloId.toString(),
        );
        articuloInsumo.rubroArticulo = rubroArticulo;
      }

      if (dto.unidadMedidaId) {
        const unidadMedida = await this.unidadMedidaService.findOne(
          dto.unidadMedidaId.toString(),
        );
        articuloInsumo.unidadMedida = unidadMedida;
      }

      // Actualizar propiedades (excluyendo urlImagen que se maneja por separado)
      const { urlImagen: _urlImagen, ...dtoWithoutImage } = dto;
      Object.assign(articuloInsumo, dtoWithoutImage);

      // Asegurar que precioVenta se actualiza correctamente
      if (dto.precioVenta !== undefined) {
        articuloInsumo.precioVenta = dto.precioVenta;
      }

      // Guardar cambios
      const updatedEntity =
        await this.articuloInsumoRepository.save(articuloInsumo);

      // Si el costo cambió, actualizar los artículos manufacturados
      if (costoPrevio !== updatedEntity.precioCompra) {
        await this.updateCosto(updatedEntity, costoPrevio);
      }

      // Actualizar imagen si se proporcionó archivo o URL
      if (imagen || dto.urlImagen !== undefined) {
        if (imagen) {
          // Si ya tenía una imagen, eliminar la anterior
          if (updatedEntity.urlImagen) {
            try {
              await this.imagenService.deleteImage(
                updatedEntity.id,
                this.CLOUDINARY_FOLDER,
              );
            } catch (error) {
              console.warn(
                `No se pudo eliminar la imagen anterior de Cloudinary: ${(error as Error).message}`,
              );
            }
          }
          const uploadResult = await this.imagenService.uploadImage(
            imagen,
            updatedEntity.id,
            this.CLOUDINARY_FOLDER,
          );
          updatedEntity.urlImagen = uploadResult.url;
        } else if (dto.urlImagen !== undefined) {
          // Manejar URL de imagen
          if (dto.urlImagen && dto.urlImagen.trim() !== '') {
            updatedEntity.urlImagen = dto.urlImagen;
          } else {
            updatedEntity.urlImagen = null;
          }
        }
        await this.articuloInsumoRepository.save(updatedEntity);
      }

      // Mapear a DTO
      return this.mapEntityToDto(updatedEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Método unificado para actualizar un artículo insumo con manejo de sucursal
   * @param id ID del artículo insumo
   * @param dto Datos a actualizar
   * @param imagen Archivo de imagen (opcional)
   * @param sucursalId ID de la sucursal
   * @returns Artículo insumo actualizado
   */
  async updateUnificado(
    id: string,
    dto: UpdateArticuloInsumoDto,
    imagen?: Express.Multer.File,
    sucursalId?: string,
  ): Promise<SerializerArticuloInsumoDto> {
    try {
      console.log('🔄 Servicio updateUnificado - ID:', id);
      console.log('🔄 Servicio updateUnificado - sucursalId:', sucursalId);
      console.log(
        '🔄 Servicio updateUnificado - DTO:',
        JSON.stringify(dto, null, 2),
      );

      // Buscar el artículo insumo existente por ID
      const articuloInsumo = await this.articuloInsumoRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      if (!articuloInsumo) {
        throw new NotFoundException(
          `Artículo insumo con ID ${id} no encontrado`,
        );
      }

      console.log(
        '✅ Artículo insumo encontrado para actualizar:',
        articuloInsumo.id,
      );
      console.log(
        '🔍 idSucursal actual del insumo:',
        articuloInsumo.idSucursal,
      );

      // Si el insumo no tiene sucursal asignada y proporcionamos una, asignarla
      if (!articuloInsumo.idSucursal && sucursalId) {
        console.log('🔧 Asignando sucursal a insumo legacy:', sucursalId);
        articuloInsumo.idSucursal = sucursalId;
      }

      // Guardar costo previo para comparar después
      const costoPrevio = articuloInsumo.precioCompra;

      // Actualizar relaciones si cambiaron
      if (dto.rubroArticuloId) {
        const rubroArticulo = await this.rubroArticuloService.findOne(
          dto.rubroArticuloId.toString(),
        );
        articuloInsumo.rubroArticulo = rubroArticulo;
      }

      if (dto.unidadMedidaId) {
        const unidadMedida = await this.unidadMedidaService.findOne(
          dto.unidadMedidaId.toString(),
        );
        articuloInsumo.unidadMedida = unidadMedida;
      }

      // Actualizar propiedades básicas (excluyendo urlImagen que se maneja por separado)
      if (dto.denominacion !== undefined) {
        articuloInsumo.denominacion = dto.denominacion;
      }
      if (dto.precioCompra !== undefined) {
        articuloInsumo.precioCompra = dto.precioCompra;
      }
      if (dto.stockActual !== undefined) {
        articuloInsumo.stockActual = dto.stockActual;
      }
      if (dto.stockMinimo !== undefined) {
        articuloInsumo.stockMinimo = dto.stockMinimo;
      }
      if (dto.stockMaximo !== undefined) {
        articuloInsumo.stockMaximo = dto.stockMaximo;
      }
      if (dto.esParaElaborar !== undefined) {
        articuloInsumo.esParaElaborar = dto.esParaElaborar;
      }
      if (dto.precioVenta !== undefined) {
        articuloInsumo.precioVenta = dto.precioVenta;
      }

      // IMPORTANTE: Usar update en lugar de save para evitar crear nueva entidad
      console.log('💾 DEBUG - Actualizando insumo con ID:', id);
      const updateResult = await this.articuloInsumoRepository.update(id, {
        denominacion: articuloInsumo.denominacion,
        precioCompra: articuloInsumo.precioCompra,
        stockActual: articuloInsumo.stockActual,
        stockMinimo: articuloInsumo.stockMinimo,
        stockMaximo: articuloInsumo.stockMaximo,
        esParaElaborar: articuloInsumo.esParaElaborar,
        precioVenta: articuloInsumo.precioVenta,
        idSucursal: articuloInsumo.idSucursal,
        rubroArticulo: articuloInsumo.rubroArticulo,
        unidadMedida: articuloInsumo.unidadMedida,
      });

      console.log('✅ Update result affected rows:', updateResult.affected);

      // Obtener la entidad actualizada
      const updatedEntity = await this.articuloInsumoRepository.findOne({
        where: { id },
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      if (!updatedEntity) {
        throw new NotFoundException('Error al recuperar el insumo actualizado');
      }

      console.log(
        '✅ Artículo insumo actualizado correctamente con ID:',
        updatedEntity.id,
      );

      // Si el costo cambió, actualizar los artículos manufacturados
      if (costoPrevio !== updatedEntity.precioCompra) {
        await this.updateCosto(updatedEntity, costoPrevio);
      }

      // Actualizar imagen si se proporcionó archivo o URL
      if (imagen || dto.urlImagen !== undefined) {
        try {
          if (imagen) {
            // Si ya tenía una imagen, intentar eliminar la anterior (no crítico si falla)
            if (updatedEntity.urlImagen) {
              try {
                await Promise.race([
                  this.imagenService.deleteImage(
                    updatedEntity.id,
                    this.CLOUDINARY_FOLDER,
                  ),
                  new Promise((_, reject) =>
                    setTimeout(
                      () =>
                        reject(new Error('Timeout eliminando imagen anterior')),
                      5000,
                    ),
                  ),
                ]);
                console.log('✅ Imagen anterior eliminada de Cloudinary');
              } catch (deleteError) {
                console.warn(
                  `⚠️ No se pudo eliminar la imagen anterior de Cloudinary (continuando): ${(deleteError as Error).message}`,
                );
                // No hacer throw aquí - continuar con la subida de la nueva imagen
              }
            }

            // Subir nueva imagen
            try {
              const uploadResult = await Promise.race([
                this.imagenService.uploadImage(
                  imagen,
                  updatedEntity.id,
                  this.CLOUDINARY_FOLDER,
                ),
                new Promise<never>((_, reject) =>
                  setTimeout(
                    () => reject(new Error('Timeout subiendo nueva imagen')),
                    10000,
                  ),
                ),
              ]);
              await this.articuloInsumoRepository.update(id, {
                urlImagen: uploadResult.url,
              });
              updatedEntity.urlImagen = uploadResult.url;
              console.log('✅ Nueva imagen subida correctamente a Cloudinary');
            } catch (uploadError) {
              console.error(
                `❌ Error al subir nueva imagen: ${(uploadError as Error).message}`,
              );
              throw new Error(
                `Error al subir imagen: ${(uploadError as Error).message}`,
              );
            }
          } else if (dto.urlImagen !== undefined) {
            // Manejar URL de imagen
            const imageUrl =
              dto.urlImagen && dto.urlImagen.trim() !== ''
                ? dto.urlImagen
                : null;
            await this.articuloInsumoRepository.update(id, {
              urlImagen: imageUrl,
            });
            updatedEntity.urlImagen = imageUrl;
            console.log('✅ URL de imagen actualizada');
          }
        } catch (imageError) {
          // Si hay error en el manejo de imágenes, log pero no hacer fallar toda la operación
          console.error(
            `❌ Error en manejo de imagen (insumo actualizado correctamente): ${(imageError as Error).message}`,
          );
          // Solo hacer throw si es un error de subida de nueva imagen, no de eliminación
          if (
            imagen &&
            (imageError as Error).message.includes('Error al subir imagen')
          ) {
            throw imageError instanceof Error
              ? imageError
              : new Error(String(imageError));
          }
        }
      }

      // Mapear a DTO
      return this.mapEntityToDto(updatedEntity);
    } catch (error) {
      console.error('❌ Error en updateUnificado:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza el costo de los artículos manufacturados que usan este insumo
   * @param articuloInsumo Insumo actualizado
   * @param costoPrevio Costo anterior del insumo
   */
  private async updateCosto(
    articuloInsumo: ArticuloInsumo,
    costoPrevio: number,
  ): Promise<void> {
    try {
      // Buscar los detalles que usan este insumo
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloInsumo: { id: articuloInsumo.id } },
        relations: ['articuloManufacturado'],
      });

      // Agrupar por artículo manufacturado para no duplicar actualizaciones
      const articulosMap = new Map<string, ArticuloManufacturado>();

      for (const detalle of detalles) {
        const articuloManufacturado = detalle.articuloManufacturado;
        articulosMap.set(articuloManufacturado.id, articuloManufacturado);

        // Calcular nuevo costo
        const subtotalPrevio = detalle.cantidad * costoPrevio;
        const subtotalNuevo = detalle.cantidad * articuloInsumo.precioCompra;
        articuloManufacturado.costo =
          (articuloManufacturado.costo || 0) - subtotalPrevio + subtotalNuevo;
      }

      // Guardar todos los artículos manufacturados actualizados
      for (const articulo of articulosMap.values()) {
        await this.articuloManufacturadoRepository.save(articulo);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina lógicamente un artículo insumo
   * @param id ID del artículo insumo
   */
  async softDelete(id: string): Promise<void> {
    try {
      await this.findOne(id); // Verificar que existe
      await this.articuloInsumoRepository.softDelete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene dependencias (manufacturados y promociones) que usan este insumo
   */
  async getDependencies(id: string) {
    try {
      // Manufacturados a través de sus detalles
      const detallesManufact =
        await this.detalleArticuloManufacturadoRepository.find({
          where: { articuloInsumo: { id } },
          relations: ['articuloManufacturado'],
        });
      const manufacturadosMap = new Map<string, ArticuloManufacturado>();
      detallesManufact.forEach((d) => {
        if (d.articuloManufacturado)
          manufacturadosMap.set(
            d.articuloManufacturado.id,
            d.articuloManufacturado,
          );
      });

      // Promociones que referencian directamente el insumo
      const promoDetallesInsumo = await this.promocionDetalleRepository.find({
        where: { articuloInsumo: { id } },
        relations: ['promocion'],
      });

      // Promociones que incluyen manufacturados que usan el insumo
      const manufacturadoIds = Array.from(manufacturadosMap.keys());
      let promoDetallesManufact: PromocionDetalle[] = [];
      if (manufacturadoIds.length > 0) {
        promoDetallesManufact = await this.promocionDetalleRepository
          .createQueryBuilder('pd')
          .leftJoinAndSelect('pd.promocion', 'promocion')
          .where('pd.id_articulo_manufacturado IN (:...ids)', {
            ids: manufacturadoIds,
          })
          .getMany();
      }

      const promocionesMap = new Map<string, Promocion>();
      [...promoDetallesInsumo, ...promoDetallesManufact].forEach((pd) => {
        if (pd.promocion) promocionesMap.set(pd.promocion.id, pd.promocion);
      });

      return {
        manufacturados: Array.from(manufacturadosMap.values()).map((m) => ({
          id: m.id,
          denominacion: m.denominacion,
          deletedAt: m.deletedAt || null,
        })),
        promociones: Array.from(promocionesMap.values()).map((p) => ({
          id: p.id,
          denominacion: p.denominacion,
          activa: p.activa,
          deletedAt: p.deletedAt || null,
        })),
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Soft delete de insumo y desactivación de manufacturados y promociones dependientes
   */
  async softDeleteCascade(id: string) {
    return this.articuloInsumoRepository.manager.transaction(
      async (manager) => {
        await this.findOne(id);

        const deps = await this.getDependencies(id);

        // Soft delete insumo
        await manager.getRepository(ArticuloInsumo).softDelete(id);

        // Soft delete manufacturados dependientes (si no estaban ya eliminados)
        if (deps.manufacturados.length > 0) {
          const ids = deps.manufacturados
            .filter((m) => !m.deletedAt)
            .map((m) => m.id);
          if (ids.length) {
            await manager.getRepository(ArticuloManufacturado).softDelete(ids);
          }
        }

        // Soft delete de promociones dependientes (directas o vía manufacturados) para mantener cascada consistente
        if (deps.promociones.length > 0) {
          const promoIdsForSoftDelete = deps.promociones
            .filter((p) => !p.deletedAt)
            .map((p) => p.id);
          if (promoIdsForSoftDelete.length) {
            await manager
              .getRepository(Promocion)
              .softDelete(promoIdsForSoftDelete);
          }
        }

        return { deletedInsumoId: id, ...deps };
      },
    );
  }

  /**
   * Restaura (reactiva) un artículo insumo previamente eliminado lógicamente
   * @param id ID del artículo insumo
   */
  async restore(id: string): Promise<ArticuloInsumo> {
    try {
      const existing = await this.articuloInsumoRepository.findOne({
        where: { id },
        withDeleted: true,
      });
      if (!existing)
        throw new NotFoundException('Artículo insumo no encontrado');
      if (existing.deletedAt) {
        await this.articuloInsumoRepository.restore(id);
        const restored = await this.articuloInsumoRepository.findOne({
          where: { id },
        });

        // Restaurar manufacturados dependientes (incluyendo soft-deleted) si TODOS sus insumos están activos
        const rawManufIds = await this.detalleArticuloManufacturadoRepository
          .createQueryBuilder('dam')
          .select('dam.id_articulo_manufacturado', 'id')
          .where('dam.id_articulo_insumo = :id', { id })
          .getRawMany<RawManufacturadoId>();
        const uniqueManufIds = Array.from(
          new Set(rawManufIds.map((r) => r.id)),
        ).filter(Boolean);
        const restauradosManufact: string[] = [];
        const pendientesManufact: string[] = [];

        for (const manufId of uniqueManufIds) {
          const fullManuf = await this.articuloManufacturadoRepository.findOne({
            where: { id: manufId },
            withDeleted: true,
          });
          if (!fullManuf) continue;
          if (!fullManuf.deletedAt) continue; // ya activo
          // Obtener detalles (insumos) del manufacturado
          const dets = await this.detalleArticuloManufacturadoRepository.find({
            where: { articuloManufacturado: { id: manufId } },
            relations: ['articuloInsumo'],
          });
          let allInsumosActivos = true;
          for (const det of dets) {
            if (det.articuloInsumo) {
              const ins = await this.articuloInsumoRepository.findOne({
                where: { id: det.articuloInsumo.id },
                withDeleted: true,
              });
              if (!ins || ins.deletedAt) {
                allInsumosActivos = false;
                break;
              }
            }
          }
          if (allInsumosActivos) {
            await this.articuloManufacturadoRepository.restore(fullManuf.id);
            restauradosManufact.push(manufId);
          } else {
            pendientesManufact.push(manufId);
          }
        }

        // Restaurar promociones dependientes (directas vía insumo o indirectas vía manufacturados restaurados)
        // 1. Obtener manufacturados restaurados ahora activos
        const manufacturadosRestaurados =
          await this.articuloManufacturadoRepository.find({
            withDeleted: true,
          });
        const activosIds = manufacturadosRestaurados
          .filter((m) => !m.deletedAt)
          .map((m) => m.id);

        // 2. Promos que referencian este insumo directamente
        const promosDirectas = await this.promocionDetalleRepository.find({
          where: { articuloInsumo: { id } },
          relations: ['promocion'],
        });
        // 3. Promos que referencian manufacturados activos afectados
        let promosPorManufact: PromocionDetalle[] = [];
        if (activosIds.length) {
          promosPorManufact = await this.promocionDetalleRepository
            .createQueryBuilder('pd')
            .leftJoinAndSelect('pd.promocion', 'promocion')
            .where('pd.id_articulo_manufacturado IN (:...ids)', {
              ids: activosIds,
            })
            .getMany();
        }
        const promoSet = new Map<string, Promocion>();
        [...promosDirectas, ...promosPorManufact].forEach((p) => {
          if (p.promocion) promoSet.set(p.promocion.id, p.promocion);
        });

        const restauradasPromos: string[] = [];
        const pendientesPromos: string[] = [];
        for (const promo of promoSet.values()) {
          const fullPromo = await this.promocionRepository.findOne({
            where: { id: promo.id },
            withDeleted: true,
            relations: [
              'detalles',
              'detalles.articuloInsumo',
              'detalles.articuloManufacturado',
            ],
          });
          if (!fullPromo) continue;
          if (!fullPromo.deletedAt) continue; // ya activa o inactiva pero no eliminada
          // Validar dependencias: todos los insumos y manufacturados sin deletedAt
          let depsActivas = true;
          for (const d of fullPromo.detalles || []) {
            if (d.articuloInsumo) {
              const ins = await this.articuloInsumoRepository.findOne({
                where: { id: d.articuloInsumo.id },
                withDeleted: true,
              });
              if (!ins || ins.deletedAt) {
                depsActivas = false;
                break;
              }
            } else if (d.articuloManufacturado) {
              const manf = await this.articuloManufacturadoRepository.findOne({
                where: { id: d.articuloManufacturado.id },
                withDeleted: true,
              });
              if (!manf || manf.deletedAt) {
                depsActivas = false;
                break;
              }
            }
          }
          if (depsActivas) {
            await this.promocionRepository.restore(fullPromo.id);
            // Activar al restaurar (similar a lógica de restorePromocion)
            if (!fullPromo.activa) {
              fullPromo.activa = true;
              await this.promocionRepository.save(fullPromo);
            }
            restauradasPromos.push(fullPromo.id);
          } else {
            pendientesPromos.push(fullPromo.id);
          }
        }

        // (Opcional) Podríamos devolver metadata; por compatibilidad retornamos el insumo restaurado.
        // Se podría exponer vía logs:
        console.log(
          '[RestoreInsumoCascade] manufacturados restaurados:',
          restauradosManufact,
          'pendientes:',
          pendientesManufact,
        );
        console.log(
          '[RestoreInsumoCascade] promociones restauradas:',
          restauradasPromos,
          'pendientes:',
          pendientesPromos,
        );
        return restored!;
      }
      return existing; // ya estaba activo
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina permanentemente un artículo insumo y su imagen
   * @param id ID del artículo insumo
   */
  async hardDeleteWithImage(id: string): Promise<void> {
    try {
      const articuloInsumo = await this.findOne(id); // Verificar que existe

      // Verificar si está relacionado con algún artículo manufacturado
      const detalles = await this.detalleArticuloManufacturadoRepository.count({
        where: { articuloInsumo: { id } },
      });

      if (detalles > 0) {
        throw new BadRequestException(
          'No se puede eliminar el insumo ya que pertenece a productos ya cargados.',
        );
      }

      // Eliminar imagen de Cloudinary si existe
      if (articuloInsumo.urlImagen) {
        try {
          await this.imagenService.deleteImage(id, this.CLOUDINARY_FOLDER);
        } catch (error) {
          console.warn(
            `No se pudo eliminar la imagen de Cloudinary para ${id}: ${(error as Error).message}`,
          );
          // Continuar con la eliminación de la base de datos incluso si falla la eliminación de Cloudinary
        }
      }

      // Eliminar entidad
      await this.articuloInsumoRepository.delete(id);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Resta stock de los insumos usados en un artículo manufacturado
   * @param detallePedido Detalle del pedido
   */
  async restarStock(detallePedido: DetallePedido): Promise<void> {
    try {
      if (!detallePedido.articuloManufacturado) {
        throw new BadRequestException(
          'El detalle debe tener un artículo manufacturado asociado.',
        );
      }

      // Obtener ingredientes con todas las relaciones necesarias
      const ingredientes =
        await this.detalleArticuloManufacturadoRepository.find({
          where: {
            articuloManufacturado: {
              id: detallePedido.articuloManufacturado.id,
            },
          },
          relations: [
            'articuloInsumo',
            'articuloInsumo.rubroArticulo',
            'articuloInsumo.unidadMedida',
          ],
        });

      // Verificar stock y restar
      for (const ingrediente of ingredientes) {
        const insumo = ingrediente.articuloInsumo;
        const stockActual = insumo.stockActual;
        const cantidadNecesaria = ingrediente.cantidad * detallePedido.cantidad;

        if (stockActual < cantidadNecesaria) {
          throw new BadRequestException(
            `No hay stock suficiente de ${insumo.denominacion}: se requieren ${cantidadNecesaria} y hay ${stockActual}.`,
          );
        }

        // Restar stock
        insumo.stockActual = stockActual - cantidadNecesaria;
        await this.articuloInsumoRepository.save(insumo);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Devuelve el stock de los insumos usados en un artículo manufacturado
   * @param detallePedido Detalle del pedido
   */
  async retornarStock(detallePedido: DetallePedido): Promise<void> {
    try {
      if (!detallePedido.articuloManufacturado) {
        throw new BadRequestException(
          'El detalle debe tener un artículo manufacturado asociado.',
        );
      }

      // Obtener ingredientes con todas las relaciones necesarias
      const ingredientes =
        await this.detalleArticuloManufacturadoRepository.find({
          where: {
            articuloManufacturado: {
              id: detallePedido.articuloManufacturado.id,
            },
          },
          relations: [
            'articuloInsumo',
            'articuloInsumo.rubroArticulo',
            'articuloInsumo.unidadMedida',
          ],
        });

      // Retornar stock
      for (const ingrediente of ingredientes) {
        const insumo = ingrediente.articuloInsumo;
        const stockActual = insumo.stockActual;
        const cantidadDevolver = ingrediente.cantidad * detallePedido.cantidad;

        // Aumentar stock
        insumo.stockActual = stockActual + cantidadDevolver;
        await this.articuloInsumoRepository.save(insumo);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Valida si hay suficiente stock para un pedido
   * @param detallePedido Detalle del pedido
   * @returns true si hay suficiente stock, false en caso contrario
   */
  async validarStock(detallePedido: DetallePedido): Promise<boolean> {
    try {
      if (!detallePedido.articuloManufacturado) {
        throw new BadRequestException(
          'El detalle debe tener un artículo manufacturado asociado.',
        );
      }

      // Obtener ingredientes con todas las relaciones necesarias
      const ingredientes =
        await this.detalleArticuloManufacturadoRepository.find({
          where: {
            articuloManufacturado: {
              id: detallePedido.articuloManufacturado.id,
            },
          },
          relations: [
            'articuloInsumo',
            'articuloInsumo.rubroArticulo',
            'articuloInsumo.unidadMedida',
          ],
        });

      // Verificar stock suficiente
      for (const ingrediente of ingredientes) {
        const stockActual = ingrediente.articuloInsumo.stockActual;
        const cantidadNecesaria = ingrediente.cantidad * detallePedido.cantidad;

        if (stockActual < cantidadNecesaria) {
          return false;
        }
      }

      return true;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza el stock y opcionalmente el precio de un insumo
   * @param idInsumo ID del insumo
   * @param stock Cantidad a añadir/restar al stock (negativo para restar)
   * @param precio Nuevo precio (opcional)
   * @param sucursalId ID de la sucursal
   * @returns Insumo actualizado
   */
  async updateStock(
    idInsumo: string,
    stock: number,
    precio?: number,
    sucursalId?: string,
  ): Promise<SerializerArticuloInsumoDto> {
    try {
      // Buscar insumo con filtro de sucursal
      const where: FindOptionsWhere<ArticuloInsumo> = {
        id: idInsumo,
        deletedAt: IsNull(),
      };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      const articuloInsumo = await this.articuloInsumoRepository.findOne({
        where,
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      if (!articuloInsumo) {
        throw new NotFoundException(
          `Artículo insumo con ID ${idInsumo} no encontrado en la sucursal especificada`,
        );
      }

      // Asegurar que stockActual es un número
      articuloInsumo.stockActual = Number(articuloInsumo.stockActual) || 0;

      // Validar stock
      if (articuloInsumo.stockActual + Number(stock) < 0) {
        throw new BadRequestException(
          'La operación resultaría en un stock negativo.',
        );
      }

      // Actualizar stock
      articuloInsumo.stockActual += Number(stock);

      // Actualizar precio si se proporcionó
      if (precio !== undefined) {
        articuloInsumo.precioCompra = Number(precio);
      }

      // Guardar cambios
      const updatedEntity =
        await this.articuloInsumoRepository.save(articuloInsumo);

      // Mapear a DTO
      return this.mapEntityToDto(updatedEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los artículos insumo activos
   * @param sucursalId Filtro opcional por sucursal
   * @returns Lista de artículos insumo
   */
  async findAllActive(
    sucursalId?: string,
  ): Promise<SerializerArticuloInsumoDto[]> {
    try {
      const where: FindOptionsWhere<ArticuloInsumo> = {
        deletedAt: IsNull(),
      };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      const entities = await this.articuloInsumoRepository.find({
        where,
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      const validEntities = entities.filter((entity) => {
        if (!entity.rubroArticulo) {
          console.warn(
            `[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'rubroArticulo' asociado es nulo. Este campo es obligatorio.`,
          );
          return false;
        }
        if (!entity.unidadMedida) {
          // Aunque la entidad ArticuloInsumo podría permitir unidadMedida nula (si la FK lo permite),
          // mapEntityToDto y SerializerArticuloInsumoDto la requieren para unidadMedidaId.
          console.warn(
            `[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'unidadMedida' asociada es nula. Se necesita para 'unidadMedidaId'.`,
          );
          return false;
        }
        return true;
      });

      // Mapear a DTOs solo las entidades válidas
      return validEntities.map((entity) => this.mapEntityToDto(entity));
    } catch (error) {
      // Si el error persiste después del filtro (ej. un error en mapEntityToDto no relacionado con esto, o un error de DB), se manejará aquí.
      if (error instanceof ErrorManager || error instanceof HttpException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      console.error('Error inesperado en findAllActive:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los artículos insumo activos con paginación
   * @param page Número de página (1-indexed)
   * @param limit Número de elementos por página
   * @param search Término de búsqueda opcional para filtrar por denominación
   * @param sucursalId Filtro opcional por sucursal
   * @param esParaElaborar Filtro opcional por tipo de insumo
   * @returns Resultado paginado con artículos insumo
   */
  async findAllActivePaginated(
    page: number,
    limit: number,
    search?: string,
    sucursalId?: string,
    esParaElaborar?: boolean,
    includeDeleted?: boolean,
    onlyDeleted?: boolean,
  ): Promise<{
    data: SerializerArticuloInsumoDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const where: FindOptionsWhere<ArticuloInsumo> = includeDeleted
        ? {}
        : { deletedAt: IsNull() };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      // Usar withDeleted para poder consultar tanto activos como eliminados si se solicita
      const queryBuilder = this.articuloInsumoRepository
        .createQueryBuilder('articuloInsumo')
        .withDeleted()
        .leftJoinAndSelect('articuloInsumo.rubroArticulo', 'rubroArticulo')
        .leftJoinAndSelect('articuloInsumo.unidadMedida', 'unidadMedida')
        .leftJoinAndSelect('articuloInsumo.sucursal', 'sucursal');

      if (onlyDeleted) {
        queryBuilder.where('articuloInsumo.deleted_at IS NOT NULL');
      } else if (!includeDeleted) {
        queryBuilder.where('articuloInsumo.deleted_at IS NULL');
      } else {
        queryBuilder.where('1=1');
      }

      if (sucursalId) {
        queryBuilder.andWhere('articuloInsumo.idSucursal = :sucursalId', {
          sucursalId,
        });
      }

      if (search && search.trim()) {
        queryBuilder.andWhere('articuloInsumo.denominacion ILIKE :search', {
          search: `%${search.trim()}%`,
        });
      }

      // Filtro por esParaElaborar
      if (esParaElaborar !== undefined) {
        console.log('🔍 SERVICE - Aplicando filtro esParaElaborar:', {
          esParaElaborar,
        });
        queryBuilder.andWhere(
          'articuloInsumo.esParaElaborar = :esParaElaborar',
          { esParaElaborar },
        );
      } else {
        console.log(
          '🔍 SERVICE - No se aplica filtro esParaElaborar (valor undefined)',
        );
      }

      // Calcular offset
      const offset = (page - 1) * limit;

      // Obtener total
      const total = await queryBuilder.getCount();

      // Obtener datos paginados
      const entities = await queryBuilder
        .orderBy('articuloInsumo.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getMany();

      // Filtrar entidades válidas
      const validEntities = entities.filter((entity) => {
        if (!entity.rubroArticulo) {
          console.warn(
            `[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'rubroArticulo' asociado es nulo.`,
          );
          return false;
        }
        if (!entity.unidadMedida) {
          console.warn(
            `[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'unidadMedida' asociada es nula.`,
          );
          return false;
        }
        return true;
      });

      // Mapear a DTOs
      const data = validEntities.map((entity) => {
        const dto = this.mapEntityToDto(entity);
        return includeDeleted || onlyDeleted
          ? { ...dto, eliminado: !!entity.deletedAt }
          : dto;
      });

      return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      if (error instanceof ErrorManager || error instanceof HttpException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      console.error('Error inesperado en findAllActivePaginated:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene insumos en stock crítico (stockActual <= stockMinimo)
   * @param sucursalId Filtro opcional por sucursal
   * @returns Lista simplificada de insumos críticos
   */
  async getStockCritico(sucursalId?: string): Promise<
    {
      id: string;
      denominacion: string;
      stockActual: number;
      stockMinimo: number;
    }[]
  > {
    try {
      const where: FindOptionsWhere<ArticuloInsumo> = {
        deletedAt: IsNull(),
      };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      const entities = await this.articuloInsumoRepository.find({
        where,
        select: ['id', 'denominacion', 'stockActual', 'stockMinimo'],
      });

      console.log(
        `[Stock Crítico] Encontrados ${entities.length} insumos para sucursal: ${sucursalId || 'todas'}`,
      );

      const criticos = entities
        .filter((entity) => {
          const esStockCritico =
            typeof entity.stockActual === 'number' &&
            typeof entity.stockMinimo === 'number' &&
            entity.stockActual <= entity.stockMinimo;
          if (esStockCritico) {
            console.log(
              `[Stock Crítico] ${entity.denominacion}: ${entity.stockActual}/${entity.stockMinimo}`,
            );
          }
          return esStockCritico;
        })
        .sort(
          (a, b) =>
            a.stockActual - a.stockMinimo - (b.stockActual - b.stockMinimo),
        );

      console.log(`[Stock Crítico] Total insumos críticos: ${criticos.length}`);

      return criticos.map((entity) => ({
        id: entity.id,
        denominacion: entity.denominacion,
        stockActual: entity.stockActual,
        stockMinimo: entity.stockMinimo,
      }));
    } catch (error) {
      console.error('[Stock Crítico] Error:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Encuentra un artículo insumo por su ID y carga sus relaciones
   * @param id ID del artículo insumo
   * @param sucursalId Filtro opcional por sucursal
   * @returns Artículo insumo serializado con datos adicionales
   */
  async findOneWithRelations(
    id: string,
    sucursalId?: string,
  ): Promise<SerializerArticuloInsumoDto> {
    try {
      const where: FindOptionsWhere<ArticuloInsumo> = {
        id,
        deletedAt: IsNull(),
      };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      const articuloInsumo = await this.articuloInsumoRepository.findOne({
        where,
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      if (!articuloInsumo) {
        throw new BadRequestException(
          `Artículo insumo con ID ${id} no encontrado en la sucursal especificada`,
        );
      }

      return this.mapEntityToDto(articuloInsumo);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea una entidad ArticuloInsumo a un DTO serializer
   * @param entity Entidad ArticuloInsumo
   * @returns DTO serializer
   */
  public mapEntityToDto(entity: ArticuloInsumo): SerializerArticuloInsumoDto {
    if (!entity) {
      console.error('mapEntityToDto fue llamado con una entidad nula.');
      throw new NotFoundException('Artículo insumo no encontrado para mapear.');
    }

    if (!entity.rubroArticulo) {
      console.error(
        `Error Crítico: ArtículoInsumo con ID ${entity.id} tiene rubroArticulo nulo, pero es non-nullable en la entidad.`,
      );
      throw new ErrorManager(
        `Datos inconsistentes: ArtículoInsumo ID ${entity.id} no tiene rubro asociado.`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    if (!entity.unidadMedida) {
      console.warn(
        `Advertencia de Datos: ArtículoInsumo con ID ${entity.id} tiene unidadMedida nula. El DTO requiere unidadMedidaId.`,
      );
      throw new ErrorManager(
        `Datos inconsistentes: ArtículoInsumo ID ${entity.id} no tiene unidad de medida asociada, pero es requerida por el DTO.`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const dto: SerializerArticuloInsumoDto = {
      id: entity.id,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,

      denominacion: entity.denominacion,
      urlImagen: entity.urlImagen || undefined,
      precioCompra: entity.precioCompra,
      stockActual: entity.stockActual,
      stockMinimo: entity.stockMinimo,
      stockMaximo: entity.stockMaximo || undefined,
      esParaElaborar: entity.esParaElaborar || false,
      precioVenta: entity.precioVenta || undefined,

      rubroArticuloId: entity.rubroArticulo.id,
      unidadMedidaId: entity.unidadMedida.id,

      rubroArticulo: {
        id: entity.rubroArticulo.id,
        denominacion: entity.rubroArticulo.denominacion,
      },
      unidadMedida: {
        id: entity.unidadMedida.id,
        denominacion: entity.unidadMedida.denominacion,
        abreviatura: entity.unidadMedida.abreviatura,
      },
    };
    return dto;
  }

  /**
   * Verifica si hay insumos con stock por debajo del mínimo
   * @param sucursalId Filtro opcional por sucursal
   * @returns Array de insumos con stock bajo
   */
  async verificarStockBajo(
    sucursalId?: string,
  ): Promise<SerializerArticuloInsumoDto[]> {
    try {
      const where: FindOptionsWhere<ArticuloInsumo> = {
        deletedAt: IsNull(),
      };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      const insumos = await this.articuloInsumoRepository.find({
        where,
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      const insumosStockBajo = insumos.filter(
        (insumo) => insumo.stockActual <= insumo.stockMinimo,
      );

      return insumosStockBajo.map((insumo) => this.mapEntityToDto(insumo));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los artículos insumo que no son para elaborar (esParaElaborar = false)
   * Estos son productos que se pueden vender directamente al cliente
   * @param sucursalId Filtro opcional por sucursal
   * @returns Lista de artículos insumo vendibles
   */
  async findInsumosVendibles(
    sucursalId?: string,
  ): Promise<SerializerArticuloInsumoDto[]> {
    try {
      const where: FindOptionsWhere<ArticuloInsumo> = {
        deletedAt: IsNull(),
        esParaElaborar: false, // Solo insumos que NO son para elaborar
      };

      if (sucursalId) {
        where.idSucursal = sucursalId;
      }

      const entities = await this.articuloInsumoRepository.find({
        where,
        relations: ['rubroArticulo', 'unidadMedida', 'sucursal'],
      });

      const validEntities = entities.filter((entity) => {
        if (!entity.rubroArticulo) {
          console.warn(
            `[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'rubroArticulo' asociado es nulo. Este campo es obligatorio.`,
          );
          return false;
        }
        if (!entity.unidadMedida) {
          console.warn(
            `[Data Integrity] Filtrando ArtículoInsumo con ID ${entity.id} porque su 'unidadMedida' asociada es nula. Se necesita para 'unidadMedidaId'.`,
          );
          return false;
        }
        return true;
      });

      // Mapear a DTOs solo las entidades válidas
      return validEntities.map((entity) => this.mapEntityToDto(entity));
    } catch (error) {
      if (error instanceof ErrorManager || error instanceof HttpException) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      console.error('Error inesperado en findInsumosVendibles:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }
}
