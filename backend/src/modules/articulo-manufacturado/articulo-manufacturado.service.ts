import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BaseService } from 'src/common/bases/base.service';
import {
  CreateArticuloManufacturadoDto,
  UpdateArticuloManufacturadoDto,
} from 'src/domain/dtos/articulo-manufacturado/articulo-manufacturado.dto';
import { ArticuloManufacturado } from 'src/domain/entities';
import { Categoria } from 'src/domain/entities/categoria.entity';
import { Repository, IsNull, Like, FindOptionsWhere } from 'typeorm';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import { ErrorManager } from 'src/common/exception/error.manager';
import { SerializerArticuloManufacturadoDto } from 'src/domain/dtos/articulo-manufacturado/serializer-articulo-manufacturado.dto';
import { ImagenService } from 'src/common/services/imagen.service';
import { PaginationDto } from 'src/common/dtos/pagination-common.dto';
import { CreateArticuloManufacturadoCompletoDto } from 'src/domain/dtos/articulo-manufacturado/create-articulo-manufacturado-completo.dto';
import { UpdateArticuloManufacturadoCompletoDto } from 'src/domain/dtos/articulo-manufacturado/update-articulo-manufacturado-completo.dto';
import { DetalleArticuloManufacturadoService } from '../detalle-articulo-manufacturado/detalle-articulo-manufacturado.service';
import { ArticuloInsumo } from '../../domain/entities/articulo-insumo.entity';
import { Promocion } from 'src/domain/entities/promocion.entity';
import { PromocionDetalle } from 'src/domain/entities/promocion-detalle.entity';

// DTO para el ranking
export class ArticuloManufacturadoRankingDto {
  id: string;
  denominacion: string;
  cantidadVendida: number;
  precioVenta: number;
  costo: number;
  ventaTotal: number;
  costoTotal: number;
  utilidadTotal: number;
}

// Interfaces para el cálculo de capacidad de producción
export interface InsumoProduccion {
  articuloInsumoId: string;
  nombre: string;
  cantidadRequerida: number;
  cantidadDisponible: number;
  unidadMedida: string;
  maxProduccionPorInsumo: number;
  esLimitante: boolean;
}

export interface CapacidadProduccion {
  articuloManufacturadoId: string;
  nombre: string;
  maxProduccion: number;
  puedeSerFabricado: boolean;
  insumos: InsumoProduccion[];
  insumosLimitantes: InsumoProduccion[];
  mensaje?: string;
}

export interface StockResultante {
  nombre: string;
  stockActual: number;
  consumo: number;
  stockResultante: number;
}

export interface SimulacionProduccion {
  viable: boolean;
  conflictos: string[];
  stockResultante: Map<string, StockResultante>;
  productosProducidos: number;
}

interface InsumoItem {
  insumoId: string;
  cantidad: number;
}

interface RankingRowRaw {
  id: string;
  denominacion: string;
  precioVenta: string | number | null;
  costo: string | number | null;
  cantidadVendida: string | number | null;
  ventaTotal: string | number | null;
  costoTotal: string | number | null;
  utilidadTotal: string | number | null;
}

interface ProductoSucursalRaw {
  id: string;
  denominacion: string;
  precioVenta: string | number | null;
  costo: string | number | null;
}

interface VentaProductoRaw {
  id: string;
  denominacion: string;
  cantidadVendida: string | number | null;
  ventaTotal: string | number | null;
  costoTotal: string | number | null;
}

interface VentaResumen {
  cantidadVendida: number;
  ventaTotal: number;
  costoTotal: number;
  utilidadTotal: number;
}

export interface PromocionResumen {
  id: string;
  denominacion: string;
  activa: boolean;
  deletedAt: string | null;
}

@Injectable()
export class ArticuloManufacturadoService extends BaseService<
  ArticuloManufacturado,
  CreateArticuloManufacturadoDto,
  UpdateArticuloManufacturadoDto
> {
  private readonly CLOUDINARY_FOLDER = 'articulos-manufacturados';

  constructor(
    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,

    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,

    @InjectRepository(Categoria)
    private readonly categoriaRepository: Repository<Categoria>,

    @InjectRepository(ArticuloInsumo) // Inyectar ArticuloInsumoRepository
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,

    @InjectRepository(Promocion)
    private readonly promocionRepository: Repository<Promocion>,

    @InjectRepository(PromocionDetalle)
    private readonly promocionDetalleRepository: Repository<PromocionDetalle>,

    private readonly imagenService: ImagenService,
    private readonly detalleArticuloManufacturadoService: DetalleArticuloManufacturadoService,
  ) {
    super(articuloManufacturadoRepository);
  }

  public mapEntityToDto(
    entity: ArticuloManufacturado,
    detalles: any[] = [],
  ): SerializerArticuloManufacturadoDto {
    const dto = new SerializerArticuloManufacturadoDto();
    Object.assign(dto, entity);
    dto.categoriaId = entity.categoria?.id || '';
    dto.detalles = detalles || [];
    return dto;
  }

  async findAllActive(
    nombre?: string,
    paginationDto?: PaginationDto,
  ): Promise<{ data: any[]; total: number; page: number; limit: number }> {
    try {
      const { page = 1, limit = 10 } = paginationDto || {};
      const skip = (page - 1) * limit;
      const where: FindOptionsWhere<ArticuloManufacturado> = {
        deletedAt: IsNull(),
      };
      if (nombre) {
        where.denominacion = Like(`%${nombre}%`);
      }
      const [data, total] =
        await this.articuloManufacturadoRepository.findAndCount({
          where,
          relations: ['categoria'],
          skip,
          take: limit,
          order: { createdAt: 'DESC' },
        });
      const dataWithInsumos = await Promise.all(
        data.map(async (item) => {
          const detalles =
            await this.detalleArticuloManufacturadoService.getByIdArticuloManufacturado(
              item.id,
            );
          return this.mapEntityToDto(item, detalles);
        }),
      );
      return {
        data: dataWithInsumos,
        total,
        page,
        limit,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async getWithInsumos(id: string) {
    try {
      // Cargar el artículo manufacturado con la relación 'categoria'
      const articuloManufacturado =
        await this.articuloManufacturadoRepository.findOne({
          where: { id },
          relations: ['categoria'],
        });
      if (!articuloManufacturado) {
        throw new NotFoundException('Artículo manufacturado no encontrado');
      }
      const detalles =
        await this.detalleArticuloManufacturadoService.getByIdArticuloManufacturado(
          id,
        );
      return this.mapEntityToDto(articuloManufacturado, detalles);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  } // Método helper privado para validar y obtener categoría
  private async validateAndGetCategoria(
    categoriaId: string,
  ): Promise<Categoria> {
    const categoria = await this.categoriaRepository.findOne({
      where: { id: categoriaId },
    });

    if (!categoria) {
      throw new NotFoundException(
        `Categoría con ID ${categoriaId} no encontrada`,
      );
    }

    return categoria;
  }

  // Método helper privado para manejar imágenes (archivo o URL)
  private async handleImageUpload(
    entity: ArticuloManufacturado,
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

  // Método helper privado para manejar insumos
  private async handleInsumos(
    articuloManufacturado: ArticuloManufacturado,
    insumos?: InsumoItem[],
  ): Promise<void> {
    if (insumos && insumos.length >= 0) {
      // Eliminar relaciones existentes
      await this.detalleArticuloManufacturadoRepository.delete({
        articuloManufacturado: { id: articuloManufacturado.id },
      });

      // Crear nuevas relaciones
      for (const insumoData of insumos) {
        const articuloInsumo = await this.articuloInsumoRepository.findOne({
          where: { id: insumoData.insumoId },
        });
        if (!articuloInsumo) {
          throw new NotFoundException(
            `Insumo con ID ${insumoData.insumoId} no encontrado.`,
          );
        }
        const nuevoDetalle = this.detalleArticuloManufacturadoRepository.create(
          {
            articuloManufacturado: articuloManufacturado,
            articuloInsumo: articuloInsumo,
            cantidad: insumoData.cantidad,
          },
        );
        await this.detalleArticuloManufacturadoRepository.save(nuevoDetalle);
      }
    }
  }

  // Método para crear artículo manufacturado completo (única vía de creación)
  async createCompleto(
    dto: CreateArticuloManufacturadoCompletoDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    try {
      // Validar y obtener la categoría
      const categoria = await this.validateAndGetCategoria(dto.categoriaId);
      // Crear el artículo manufacturado
      console.log('🔍 [ArticuloService] createCompleto - DTO recibido:', dto);
      console.log(
        '🔍 [ArticuloService] createCompleto - sucursalId del DTO:',
        dto.sucursalId,
      );

      const articuloManufacturado = this.articuloManufacturadoRepository.create(
        {
          denominacion: dto.denominacion,
          descripcion: dto.descripcion,
          tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
          costo: dto.costo || 0,
          precioVenta: dto.precioVenta,
          categoria,
          urlImagen: null,
          idSucursal: dto.sucursalId, // ✅ CORREGIDO: usar idSucursal (campo de la entidad)
        },
      );

      console.log(
        '🔍 [ArticuloService] createCompleto - Entidad a guardar:',
        articuloManufacturado,
      );
      let savedEntity = await this.articuloManufacturadoRepository.save(
        articuloManufacturado,
      );
      // Subir imagen a Cloudinary y guardar la URL
      const finalImageUrl = await this.handleImageUpload(
        savedEntity,
        imagen,
        imageUrl,
      );
      if (finalImageUrl) {
        savedEntity.urlImagen = finalImageUrl;
        savedEntity =
          await this.articuloManufacturadoRepository.save(savedEntity);
      }
      // Crear detalles de insumos
      if (dto.insumos && Array.isArray(dto.insumos) && dto.insumos.length > 0) {
        for (const insumo of dto.insumos) {
          const articuloInsumo = await this.articuloInsumoRepository.findOne({
            where: { id: insumo.insumoId },
          });
          if (!articuloInsumo) {
            throw new NotFoundException(
              `Insumo con ID ${insumo.insumoId} no encontrado.`,
            );
          }
          const detalle = this.detalleArticuloManufacturadoRepository.create({
            articuloManufacturado: savedEntity,
            articuloInsumo,
            cantidad: insumo.cantidad,
          });
          await this.detalleArticuloManufacturadoRepository.save(detalle);
        }
      }
      // Retornar el DTO serializado, asegurando que el artículo existe
      const finalEntity = await this.articuloManufacturadoRepository.findOne({
        where: { id: savedEntity.id },
        relations: ['categoria'],
      });
      if (!finalEntity) {
        throw new NotFoundException(
          'No se pudo cargar el artículo manufacturado recién creado',
        );
      }
      // Obtener detalles/insumos para el artículo recién creado
      const detalles =
        await this.detalleArticuloManufacturadoService.getByIdArticuloManufacturado(
          finalEntity.id,
        );
      return { ...this.mapEntityToDto(finalEntity), detalles };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Método unificado para actualización desde el endpoint base
  async updateUnificado(
    id: string,
    dto: UpdateArticuloManufacturadoDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    console.log('=== UPDATE UNIFICADO - BACKEND ===');
    console.log('ID recibido:', id);
    console.log('DTO recibido:', dto);
    console.log('Tipo de dto.insumos:', typeof dto.insumos);
    console.log('dto.insumos valor:', dto.insumos);

    // Asegurar que insumos sea un array válido aunque llegue como string
    let insumos: InsumoItem[] = [];
    const rawInsumos: unknown = dto.insumos;
    if (rawInsumos) {
      if (typeof rawInsumos === 'string') {
        try {
          const parsed: unknown = JSON.parse(rawInsumos);
          if (Array.isArray(parsed)) {
            insumos = parsed as InsumoItem[];
            console.log('Insumos parseados desde string:', insumos);
          }
        } catch (error) {
          console.log('Error al parsear insumos desde string:', error);
          insumos = [];
        }
      } else if (Array.isArray(rawInsumos)) {
        insumos = rawInsumos as InsumoItem[];
        console.log('Insumos ya eran array:', insumos);
      }
    }

    console.log('Insumos finales procesados:', insumos);
    console.log('Cantidad de insumos:', insumos.length);

    if (insumos.length > 0) {
      // Validar estructura de insumos antes de pasar a updateCompleto
      const insumosValidos = insumos.filter(
        (insumo) =>
          insumo &&
          typeof insumo === 'object' &&
          insumo.insumoId &&
          typeof insumo.cantidad === 'number' &&
          insumo.cantidad > 0,
      );

      if (insumosValidos.length > 0) {
        console.log(
          'Enviando a updateCompleto con insumos válidos:',
          insumosValidos,
        );
        const dtoCompleto: UpdateArticuloManufacturadoCompletoDto = {
          denominacion: dto.denominacion,
          descripcion: dto.descripcion,
          tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
          precioVenta: dto.precioVenta,
          costo: dto.costo,
          categoriaId: dto.categoriaId,
          insumos: insumosValidos,
        };
        return this.updateCompleto(id, dtoCompleto, imagen, imageUrl);
      } else {
        console.log(
          'No hay insumos válidos, continuando con actualización simple',
        );
      }
    }

    // Si no hay insumos, usar actualización simple usando el método base
    try {
      // Verificar que el artículo existe
      const articuloExistente = await this.findOne(id);

      // Validar y obtener la categoría si se proporciona
      let categoria = articuloExistente.categoria;
      if (dto.categoriaId) {
        categoria = await this.validateAndGetCategoria(dto.categoriaId);
      }

      // Actualizar campos básicos
      const datosActualizacion: Partial<ArticuloManufacturado> = {
        ...articuloExistente,
        ...(dto.denominacion && { denominacion: dto.denominacion }),
        ...(dto.descripcion !== undefined && { descripcion: dto.descripcion }),
        ...(dto.tiempoEstimadoCocina !== undefined && {
          tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
        }),
        ...(dto.precioVenta !== undefined && { precioVenta: dto.precioVenta }),
        ...(dto.costo !== undefined && { costo: dto.costo }),
        categoria,
      };

      // Actualizar artículo manufacturado
      await this.articuloManufacturadoRepository.update(id, datosActualizacion);

      // Manejar imagen si se proporciona
      const finalImageUrl = await this.handleImageUpload(
        articuloExistente,
        imagen,
        imageUrl,
      );
      if (finalImageUrl) {
        await this.articuloManufacturadoRepository.update(id, {
          urlImagen: finalImageUrl,
        });
      }

      // Obtener el artículo actualizado con sus relaciones
      const articuloActualizado =
        await this.articuloManufacturadoRepository.findOne({
          where: { id },
          relations: ['categoria'],
        });

      if (!articuloActualizado) {
        throw new NotFoundException(
          'No se pudo cargar el artículo manufacturado actualizado',
        );
      }

      return this.mapEntityToDto(articuloActualizado);
    } catch (error) {
      console.error('Error en updateUnificado:', error);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      throw ErrorManager.createSignatureError(
        `Error al actualizar artículo manufacturado: ${(error as Error).message}`,
      );
    }
  }

  // Método unificado para creación desde el endpoint base
  async createUnificado(
    dto: CreateArticuloManufacturadoDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    // Asegurar que insumos sea un array válido aunque llegue como string
    let insumos: InsumoItem[] = [];
    const rawInsumos: unknown = dto.insumos;
    if (rawInsumos) {
      if (typeof rawInsumos === 'string') {
        try {
          const parsed: unknown = JSON.parse(rawInsumos);
          insumos = Array.isArray(parsed) ? (parsed as InsumoItem[]) : [];
        } catch {
          insumos = [];
        }
      } else if (Array.isArray(rawInsumos)) {
        insumos = rawInsumos as InsumoItem[];
      }
    }
    if (insumos.length > 0) {
      // Llama a createCompleto con insumos bien formateados
      const dtoCompleto: CreateArticuloManufacturadoCompletoDto = {
        denominacion: dto.denominacion,
        descripcion: dto.descripcion,
        tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
        precioVenta: dto.precioVenta as number,
        costo: dto.costo,
        categoriaId: dto.categoriaId,
        sucursalId: dto.sucursalId,
        insumos,
      };
      return this.createCompleto(dtoCompleto, imagen, imageUrl);
    }
    try {
      console.log('🔍 [ArticuloService] createUnificado - DTO recibido:', dto);
      console.log(
        '🔍 [ArticuloService] createUnificado - sucursalId del DTO:',
        dto.sucursalId,
      );

      const categoria = await this.validateAndGetCategoria(dto.categoriaId);
      const articuloManufacturado = this.articuloManufacturadoRepository.create(
        {
          denominacion: dto.denominacion,
          descripcion: dto.descripcion,
          tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
          costo: dto.costo || 0,
          precioVenta: dto.precioVenta,
          categoria,
          urlImagen: null,
          idSucursal: dto.sucursalId, // ✅ CORREGIDO: usar idSucursal (campo de la entidad)
        },
      );

      console.log(
        '🔍 [ArticuloService] createUnificado - Entidad a guardar:',
        articuloManufacturado,
      );
      let savedEntity = await this.articuloManufacturadoRepository.save(
        articuloManufacturado,
      );
      const finalImageUrl = await this.handleImageUpload(
        savedEntity,
        imagen,
        imageUrl,
      );
      if (finalImageUrl) {
        savedEntity.urlImagen = finalImageUrl;
        savedEntity =
          await this.articuloManufacturadoRepository.save(savedEntity);
      }
      const finalEntity = await this.articuloManufacturadoRepository.findOne({
        where: { id: savedEntity.id },
        relations: ['categoria'],
      });
      if (!finalEntity) {
        throw new NotFoundException(
          'No se pudo cargar el artículo manufacturado recién creado',
        );
      }
      return this.mapEntityToDto(finalEntity);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Método para actualizar artículo manufacturado completo (incluyendo insumos)
  async updateCompleto(
    id: string,
    dto: UpdateArticuloManufacturadoCompletoDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    try {
      // Verificar que el artículo existe
      const articuloExistente = await this.findOne(id);

      // Validar y obtener la categoría si se proporciona
      let categoria = articuloExistente.categoria;
      if (dto.categoriaId) {
        categoria = await this.validateAndGetCategoria(dto.categoriaId);
      }

      // Actualizar campos básicos
      const datosActualizacion: Partial<ArticuloManufacturado> = {
        ...articuloExistente,
        ...(dto.denominacion && { denominacion: dto.denominacion }),
        ...(dto.descripcion !== undefined && { descripcion: dto.descripcion }),
        ...(dto.tiempoEstimadoCocina !== undefined && {
          tiempoEstimadoCocina: dto.tiempoEstimadoCocina,
        }),
        ...(dto.precioVenta !== undefined && { precioVenta: dto.precioVenta }),
        ...(dto.costo !== undefined && { costo: dto.costo }),
        categoria,
      };

      // Actualizar artículo manufacturado
      await this.articuloManufacturadoRepository.update(id, datosActualizacion);

      // Manejar imagen si se proporciona
      const finalImageUrl = await this.handleImageUpload(
        articuloExistente,
        imagen,
        imageUrl,
      );
      if (finalImageUrl) {
        await this.articuloManufacturadoRepository.update(id, {
          urlImagen: finalImageUrl,
        });
      }

      // Manejar insumos si se proporcionan
      if (dto.insumos && Array.isArray(dto.insumos) && dto.insumos.length > 0) {
        console.log('Procesando insumos en updateCompleto:', dto.insumos);

        // Usar transacción para asegurar consistencia
        await this.articuloManufacturadoRepository.manager.transaction(
          async (transactionalEntityManager) => {
            // Eliminar todos los detalles existentes para este artículo
            await transactionalEntityManager.delete(
              DetalleArticuloManufacturado,
              {
                articuloManufacturado: { id },
              },
            );

            // Crear nuevos detalles
            if (dto.insumos && dto.insumos.length > 0) {
              for (let i = 0; i < dto.insumos.length; i++) {
                const insumo = dto.insumos[i];
                console.log(`Procesando insumo ${i + 1}:`, insumo);

                // Validar que el insumo tenga los datos necesarios
                if (
                  !insumo.insumoId ||
                  !insumo.cantidad ||
                  insumo.cantidad <= 0
                ) {
                  throw new BadRequestException(
                    `El insumo ${i + 1} no tiene datos válidos`,
                  );
                }

                // Verificar que el artículo insumo existe
                const articuloInsumo = await transactionalEntityManager.findOne(
                  ArticuloInsumo,
                  {
                    where: { id: insumo.insumoId },
                  },
                );

                if (!articuloInsumo) {
                  throw new NotFoundException(
                    `Insumo con ID ${insumo.insumoId} no encontrado.`,
                  );
                }

                // Usar SQL directo para insertar el detalle para evitar problemas de mapping
                await transactionalEntityManager.query(
                  `INSERT INTO detalle_articulo_manufacturado (cantidad, id_articulo_manufacturado, id_articulo_insumo)
               VALUES ($1, $2, $3)`,
                  [insumo.cantidad, id, insumo.insumoId],
                );

                console.log(`✅ Insumo ${i + 1} procesado correctamente`);
              }
            }
          },
        );
      }

      // Obtener el artículo actualizado con sus relaciones
      const articuloActualizado =
        await this.articuloManufacturadoRepository.findOne({
          where: { id },
          relations: ['categoria'],
        });

      if (!articuloActualizado) {
        throw new NotFoundException(
          'No se pudo cargar el artículo manufacturado actualizado',
        );
      }

      // Obtener detalles actualizados
      const detalles =
        await this.detalleArticuloManufacturadoService.getByIdArticuloManufacturado(
          id,
        );

      return { ...this.mapEntityToDto(articuloActualizado), detalles };
    } catch (error) {
      console.error('Error en updateCompleto:', error);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error instanceof Error ? error : new Error(String(error));
      }
      throw ErrorManager.createSignatureError(
        `Error al actualizar artículo manufacturado: ${(error as Error).message}`,
      );
    }
  }

  async softDelete(id: string): Promise<void> {
    try {
      await this.findOne(id);

      // Buscar promociones que incluyan este manufacturado
      const detalles = await this.promocionDetalleRepository.find({
        where: { articuloManufacturado: { id } },
        relations: ['promocion'],
      });
      const promoIds = Array.from(
        new Set(
          detalles
            .filter((d) => d.promocion)
            .map((d) => d.promocion?.id)
            .filter((promoId): promoId is string => Boolean(promoId)),
        ),
      );

      // Soft delete del manufacturado
      await this.articuloManufacturadoRepository.softDelete(id);

      if (promoIds.length) {
        // Soft delete en cascada de promociones que lo referencian
        await this.promocionRepository.softDelete(promoIds);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Restaura un artículo manufacturado previamente eliminado (soft delete)
   * Nota: NO restaura automáticamente promociones; se puede manejar manualmente.
   */
  async restore(id: string): Promise<ArticuloManufacturado> {
    const entity = await this.articuloManufacturadoRepository.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!entity)
      throw new NotFoundException('Artículo manufacturado no encontrado');
    // Validar insumos antes de restaurar
    // Obtener detalles con insumos asociados
    const detalles = await this.detalleArticuloManufacturadoRepository.find({
      where: { articuloManufacturado: { id } },
      relations: ['articuloInsumo'],
      withDeleted: true,
    });
    const insumosInactivos: string[] = [];
    for (const det of detalles) {
      if (det.articuloInsumo) {
        const insumoRel = det.articuloInsumo;
        const insumo = await this.articuloInsumoRepository.findOne({
          where: { id: insumoRel.id },
          withDeleted: true,
        });
        if (!insumo || insumo.deletedAt) {
          insumosInactivos.push(
            insumoRel.denominacion || `Insumo ${insumoRel.id}`,
          );
        }
      }
    }
    if (insumosInactivos.length > 0) {
      throw new BadRequestException(
        'No se puede restaurar el artículo manufacturado. Contiene insumos eliminados: ' +
          insumosInactivos.join(', '),
      );
    }

    if (entity.deletedAt) {
      await this.articuloManufacturadoRepository.restore(id);
    }
    // Refrescar entidad restaurada
    const refreshed = await this.articuloManufacturadoRepository.findOne({
      where: { id },
    });
    if (!refreshed)
      throw new NotFoundException(
        'Artículo manufacturado no encontrado tras restaurar',
      );

    // Buscar promociones (incluyendo soft-deleted) que dependan de este manufacturado
    const detallesPromo = await this.promocionDetalleRepository.find({
      where: { articuloManufacturado: { id } },
      relations: ['promocion'],
      withDeleted: true, // for safety aunque TypeORM ignora en relaciones
    });

    const promoIds = Array.from(
      new Set(
        detallesPromo
          .map((d) => d.promocion?.id)
          .filter((promoId): promoId is string => Boolean(promoId)),
      ),
    );

    for (const promoId of promoIds) {
      try {
        // Cargar promoción con detalles y ambos tipos de artículos (incluyendo borrados)
        let promo = await this.promocionRepository.findOne({
          where: { id: promoId },
          withDeleted: true,
          relations: [
            'detalles',
            'detalles.articuloManufacturado',
            'detalles.articuloInsumo',
          ],
        });
        if (!promo) continue;

        // Si la promo estaba soft-deleted por la cascada, restaurarla
        if (promo.deletedAt) {
          await this.promocionRepository.restore(promoId);
          promo = await this.promocionRepository.findOne({
            where: { id: promoId },
            withDeleted: true,
            relations: [
              'detalles',
              'detalles.articuloManufacturado',
              'detalles.articuloInsumo',
            ],
          });
          if (!promo) continue;
        }

        // Validar dependencias (todas deben estar activas / no soft-deleted)
        let _allDepsActive = true;
        if (promo.detalles && promo.detalles.length) {
          for (const det of promo.detalles) {
            if (det.articuloManufacturado) {
              const m = await this.articuloManufacturadoRepository.findOne({
                where: { id: det.articuloManufacturado.id },
                withDeleted: true,
              });
              if (!m || m.deletedAt) {
                _allDepsActive = false;
                break;
              }
            } else if (det.articuloInsumo) {
              const insumo = await this.articuloInsumoRepository.findOne({
                where: { id: det.articuloInsumo.id },
                withDeleted: true,
              });
              if (!insumo || insumo.deletedAt) {
                _allDepsActive = false;
                break;
              }
            }
          }
        }

        // Nueva política solicitada: activar siempre al restaurar
        // (Se mantiene validación previa por si se quiere usar en el futuro)
        if (!promo.activa) {
          promo.activa = true;
          await this.promocionRepository.save(promo);
        }
      } catch (e) {
        // Loguear pero no impedir la restauración del manufacturado
        console.warn(
          '[RestoreManufacturado] Error procesando promoción dependiente',
          promoId,
          e,
        );
      }
    }

    return refreshed;
  }

  /**
   * Paginated con flags includeDeleted / onlyDeleted similar a UnidadMedida
   */
  async findAllPaginated(
    page: number = 1,
    limit: number = 10,
    search?: string,
    includeDeleted?: boolean,
    onlyDeleted?: boolean,
    sucursalId?: string,
  ) {
    const qb = this.articuloManufacturadoRepository
      .createQueryBuilder('am')
      .leftJoinAndSelect('am.categoria', 'categoria');

    if (includeDeleted || onlyDeleted) qb.withDeleted();
    if (onlyDeleted) qb.where('am.deletedAt IS NOT NULL');
    else if (!includeDeleted) qb.where('am.deletedAt IS NULL');

    if (sucursalId) {
      qb.andWhere('am.id_sucursal = :sucursalId', { sucursalId });
    }

    if (search && search.trim() !== '') {
      qb.andWhere('LOWER(am.denominacion) LIKE LOWER(:s)', {
        s: `%${search.trim()}%`,
      });
    }

    qb.orderBy('am.denominacion', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);
    const [items, total] = await qb.getManyAndCount();

    const data = await Promise.all(
      items.map(async (item) => {
        // Si está soft deleted, no intentamos validar existencia en servicio de detalles
        if (item.deletedAt) {
          return this.mapEntityToDto(item, []);
        }
        try {
          const detalles =
            await this.detalleArticuloManufacturadoService.getByIdArticuloManufacturado(
              item.id,
            );
          return this.mapEntityToDto(item, detalles);
        } catch {
          // En caso de error (raro), devolver sin detalles para no romper listado
          return this.mapEntityToDto(item, []);
        }
      }),
    );
    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Dependencias: promociones que incluyen este manufacturado.
   */
  async getDependencies(id: string) {
    const articulo = await this.articuloManufacturadoRepository.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!articulo)
      throw new NotFoundException('Artículo manufacturado no encontrado');

    const detalles = await this.promocionDetalleRepository.find({
      where: { articuloManufacturado: { id } },
      relations: ['promocion'],
      withDeleted: true,
    });
    const promocionesMap = new Map<string, PromocionResumen>();
    detalles.forEach((d) => {
      if (d.promocion) {
        const p = d.promocion;
        promocionesMap.set(p.id, {
          id: p.id,
          denominacion: p.denominacion,
          activa: p.activa,
          deletedAt: p.deletedAt || null,
        });
      }
    });
    const promociones = Array.from(promocionesMap.values());
    return {
      articulo: { id: articulo.id, denominacion: articulo.denominacion },
      counts: { promociones: promociones.length },
      promociones,
    };
  }

  async ranking(
    desde?: Date,
    hasta?: Date,
  ): Promise<ArticuloManufacturadoRankingDto[]> {
    try {
      desde = desde || new Date(0); // 1970-01-01
      hasta = hasta || new Date(); // Fecha actual

      // Convertir a inicios/fin de día
      const desdeInicio = new Date(desde);
      desdeInicio.setHours(0, 0, 0, 0);

      const hastaFin = new Date(hasta);
      hastaFin.setHours(23, 59, 59, 999);

      // Consulta mejorada para obtener ranking con más datos
      const result = await this.articuloManufacturadoRepository
        .createQueryBuilder('am')
        .select('am.id', 'id')
        .addSelect('am.denominacion', 'denominacion')
        .addSelect('am.precioVenta', 'precioVenta')
        .addSelect('am.costo', 'costo')
        .addSelect('SUM(dp.cantidad)', 'cantidadVendida')
        .addSelect('SUM(dp.subtotal)', 'ventaTotal')
        .addSelect('SUM(dp.subtotalCosto)', 'costoTotal')
        .addSelect('SUM(dp.subtotal) - SUM(dp.subtotalCosto)', 'utilidadTotal')
        .innerJoin(
          'detalle_pedido',
          'dp',
          'dp.id_articulo_manufacturado = am.id',
        )
        .innerJoin('pedido', 'p', 'p.id = dp.id_pedido')
        .where('p.created_at BETWEEN :desde AND :hasta', {
          desde: desdeInicio,
          hasta: hastaFin,
        })
        .andWhere('am.deleted_at IS NULL') // Solo artículos manufacturados no eliminados
        .andWhere('dp.deleted_at IS NULL') // Solo detalles no eliminados
        .andWhere('p.deleted_at IS NULL') // Solo pedidos no eliminados
        .groupBy('am.id, am.denominacion, am.precioVenta, am.costo')
        .orderBy('"cantidadVendida"', 'DESC') // Usar comillas para case-sensitive
        .getRawMany<RankingRowRaw>();

      // Si no hay datos reales, generar datos de demostración
      if (result.length === 0) {
        console.log(
          'No se encontraron datos de ventas reales, generando datos de demostración...',
        );

        const articulosManufacturados =
          await this.articuloManufacturadoRepository.find({
            where: { deletedAt: IsNull() },
            take: 5, // Tomar solo los primeros 5 artículos
            relations: ['categoria'],
          });

        return articulosManufacturados
          .map((articulo) => {
            const cantidadDemo = Math.floor(Math.random() * 20) + 5; // Entre 5 y 25 unidades
            const ventaTotal = cantidadDemo * (articulo.precioVenta || 25);
            const costoTotal = cantidadDemo * (articulo.costo || 10);

            return {
              id: articulo.id,
              denominacion: articulo.denominacion,
              cantidadVendida: cantidadDemo,
              precioVenta: articulo.precioVenta || 25,
              costo: articulo.costo || 10,
              ventaTotal: ventaTotal,
              costoTotal: costoTotal,
              utilidadTotal: ventaTotal - costoTotal,
            };
          })
          .sort((a, b) => b.cantidadVendida - a.cantidadVendida);
      }

      // Mapear el resultado al DTO con datos completos
      return result.map((item) => ({
        id: item.id,
        denominacion: item.denominacion,
        cantidadVendida: Number(item.cantidadVendida || 0),
        precioVenta: Number(item.precioVenta || 0),
        costo: Number(item.costo || 0),
        ventaTotal: Number(item.ventaTotal || 0),
        costoTotal: Number(item.costoTotal || 0),
        utilidadTotal: Number(item.utilidadTotal || 0),
      }));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  } // Método consolidado para actualizar solo la imagen
  async updateImage(
    id: string,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    try {
      const articuloManufacturado = await this.findOne(id);

      if (imagen) {
        if (articuloManufacturado.urlImagen) {
          try {
            await this.imagenService.deleteImage(
              articuloManufacturado.id,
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
          articuloManufacturado.id,
          this.CLOUDINARY_FOLDER,
        );
        articuloManufacturado.urlImagen = cloudinaryResponse.url;
      } else if (imageUrl !== undefined) {
        if (imageUrl && imageUrl.trim() !== '') {
          articuloManufacturado.urlImagen = imageUrl;
        } else {
          articuloManufacturado.urlImagen = null;
        }
      }

      await this.articuloManufacturadoRepository.save(articuloManufacturado);

      return this.mapEntityToDto(articuloManufacturado);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async hardDelete(id: string): Promise<void> {
    // Renombrado desde hardDelete y consolidado
    try {
      const articuloManufacturado = await this.findOne(id); // Verifica existencia

      const hasPedidos = await this.articuloManufacturadoRepository
        .createQueryBuilder('am')
        .innerJoin(
          'detalle_pedido',
          'dp',
          'dp.id_articulo_manufacturado = am.id',
        )
        .where('am.id = :id', { id })
        .getCount();

      if (hasPedidos > 0) {
        throw new BadRequestException(
          'El artículo manufacturado no se puede eliminar definitivamente porque está asociado a pedidos.',
        );
      }

      await this.detalleArticuloManufacturadoRepository.delete({
        articuloManufacturado: { id: articuloManufacturado.id },
      });

      if (articuloManufacturado.urlImagen) {
        try {
          // Asumimos que deleteImage usa el ID de la entidad para encontrar/borrar la imagen en Cloudinary
          await this.imagenService.deleteImage(
            articuloManufacturado.id,
            this.CLOUDINARY_FOLDER,
          );
        } catch (error) {
          console.warn(
            `No se pudo eliminar la imagen de Cloudinary para ${id}: ${(error as Error).message}`,
          );
          // Continuar con la eliminación de la base de datos incluso si falla la eliminación de Cloudinary
        }
      }

      await this.articuloManufacturadoRepository.remove(articuloManufacturado); // Usar remove para cascadas/listeners
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // =============== MÉTODOS DE CÁLCULO DE PRODUCCIÓN ===============

  /**
   * Calcula cuántas unidades de un producto manufacturado se pueden fabricar
   * basándose en el stock actual de sus insumos
   */
  async calculateProductionCapacity(
    articuloManufacturadoId: string,
  ): Promise<CapacidadProduccion> {
    try {
      // Obtener el artículo manufacturado
      const articuloManufacturado =
        await this.articuloManufacturadoRepository.findOne({
          where: { id: articuloManufacturadoId },
          relations: ['categoria'],
        });

      if (!articuloManufacturado) {
        throw new NotFoundException(
          `Artículo manufacturado con ID ${articuloManufacturadoId} no encontrado`,
        );
      }

      // Obtener los detalles (insumos requeridos)
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloManufacturado: { id: articuloManufacturadoId } },
        relations: ['articuloInsumo', 'articuloInsumo.unidadMedida'],
      });

      if (detalles.length === 0) {
        return {
          articuloManufacturadoId,
          nombre: articuloManufacturado.denominacion,
          maxProduccion: 0,
          puedeSerFabricado: false,
          insumos: [],
          insumosLimitantes: [],
          mensaje: 'No tiene insumos definidos',
        };
      }

      const insumos: InsumoProduccion[] = [];
      let maxProduccionTotal = Number.MAX_SAFE_INTEGER;

      // Analizar cada insumo requerido
      for (const detalle of detalles) {
        const insumo = detalle.articuloInsumo;
        const cantidadRequerida = detalle.cantidad;
        const cantidadDisponible = insumo.stockActual || 0;

        // Calcular cuántas unidades se pueden hacer con este insumo
        const maxProduccionPorInsumo =
          cantidadRequerida > 0
            ? Math.floor(cantidadDisponible / cantidadRequerida)
            : 0;

        // El insumo más limitante determina la producción máxima
        if (maxProduccionPorInsumo < maxProduccionTotal) {
          maxProduccionTotal = maxProduccionPorInsumo;
        }

        insumos.push({
          articuloInsumoId: insumo.id,
          nombre: insumo.denominacion,
          cantidadRequerida,
          cantidadDisponible,
          unidadMedida: insumo.unidadMedida?.denominacion || 'unidad',
          maxProduccionPorInsumo,
          esLimitante: false, // Se calculará después
        });
      }

      // Marcar los insumos limitantes
      const insumosLimitantes = insumos.filter((insumo) => {
        const esLimitante =
          insumo.maxProduccionPorInsumo === maxProduccionTotal;
        insumo.esLimitante = esLimitante;
        return esLimitante;
      });

      return {
        articuloManufacturadoId,
        nombre: articuloManufacturado.denominacion,
        maxProduccion: maxProduccionTotal,
        puedeSerFabricado: maxProduccionTotal > 0,
        insumos,
        insumosLimitantes,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Calcula la capacidad de producción para múltiples productos manufacturados
   */
  async calculateBatchProductionCapacity(articulosManufacturadosIds: string[]) {
    try {
      const productos: CapacidadProduccion[] = [];
      let totalUnidadesProducibles = 0;
      let productosProducibles = 0;

      for (const id of articulosManufacturadosIds) {
        const calculo = await this.calculateProductionCapacity(id);
        productos.push(calculo);

        if (calculo.puedeSerFabricado) {
          productosProducibles++;
          totalUnidadesProducibles += calculo.maxProduccion;
        }
      }

      return {
        productos,
        resumen: {
          totalProductos: articulosManufacturadosIds.length,
          productosProducibles,
          productosNoProducibles:
            articulosManufacturadosIds.length - productosProducibles,
          totalUnidadesProducibles,
        },
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los productos manufacturados con su capacidad de producción
   */
  async getAllWithProductionCapacity() {
    try {
      // Obtener todos los productos activos
      const productos = await this.articuloManufacturadoRepository.find({
        where: { deletedAt: IsNull() },
        relations: ['categoria'],
      });

      const productosConCapacidad: (ArticuloManufacturado & {
        capacidadProduccion: CapacidadProduccion;
      })[] = [];

      for (const producto of productos) {
        const capacidad = await this.calculateProductionCapacity(producto.id);
        productosConCapacidad.push({
          ...producto,
          capacidadProduccion: capacidad,
        });
      }

      // Ordenar por capacidad de producción (mayor a menor)
      productosConCapacidad.sort(
        (a, b) =>
          b.capacidadProduccion.maxProduccion -
          a.capacidadProduccion.maxProduccion,
      );

      return productosConCapacidad;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Simula la producción de un lote y calcula el stock resultante
   */
  async simulateProduction(
    productionPlan: { articuloManufacturadoId: string; cantidad: number }[],
  ) {
    try {
      const simulationResult: SimulacionProduccion = {
        viable: true,
        conflictos: [],
        stockResultante: new Map<string, StockResultante>(),
        productosProducidos: productionPlan.length,
      };

      // Crear un mapa de consumo de insumos total
      const totalConsumo = new Map<string, number>();

      // Calcular el consumo total de cada insumo
      for (const plan of productionPlan) {
        const detalles = await this.detalleArticuloManufacturadoRepository.find(
          {
            where: {
              articuloManufacturado: { id: plan.articuloManufacturadoId },
            },
            relations: ['articuloInsumo'],
          },
        );

        for (const detalle of detalles) {
          const insumoId = detalle.articuloInsumo.id;
          const consumoTotal = detalle.cantidad * plan.cantidad;

          if (totalConsumo.has(insumoId)) {
            totalConsumo.set(
              insumoId,
              (totalConsumo.get(insumoId) || 0) + consumoTotal,
            );
          } else {
            totalConsumo.set(insumoId, consumoTotal);
          }
        }
      }

      // Verificar disponibilidad y calcular stock resultante
      for (const [insumoId, consumo] of totalConsumo) {
        const insumo = await this.articuloInsumoRepository.findOne({
          where: { id: insumoId },
        });

        if (!insumo) {
          simulationResult.conflictos.push(`Insumo ${insumoId} no encontrado`);
          simulationResult.viable = false;
          continue;
        }

        const stockActual = insumo.stockActual || 0;
        const stockResultante = stockActual - consumo;

        if (stockResultante < 0) {
          simulationResult.conflictos.push(
            `${insumo.denominacion}: Stock insuficiente. Disponible: ${stockActual}, Requerido: ${consumo}`,
          );
          simulationResult.viable = false;
        }

        simulationResult.stockResultante.set(insumoId, {
          nombre: insumo.denominacion,
          stockActual,
          consumo,
          stockResultante: Math.max(0, stockResultante),
        });
      }

      return {
        viable: simulationResult.viable,
        conflictos: simulationResult.conflictos,
        stockResultante: Array.from(simulationResult.stockResultante.values()),
        productosProducidos: simulationResult.productosProducidos,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // ==================== MÉTODOS ESPECÍFICOS POR SUCURSAL ====================

  async rankingBySucursal(
    sucursalId: string,
    desde?: Date,
    hasta?: Date,
  ): Promise<ArticuloManufacturadoRankingDto[]> {
    try {
      desde = desde || new Date(0); // 1970-01-01
      hasta = hasta || new Date(); // Fecha actual

      // Convertir a inicios/fin de día
      const desdeInicio = new Date(desde);
      desdeInicio.setHours(0, 0, 0, 0);

      const hastaFin = new Date(hasta);
      hastaFin.setHours(23, 59, 59, 999);

      console.log(`[Ranking] Buscando productos para sucursal: ${sucursalId}`);
      console.log(
        `[Ranking] Período: ${desdeInicio.toISOString()} - ${hastaFin.toISOString()}`,
      );

      // CONSULTA DIRECTA: Obtener TODOS los productos manufacturados de la sucursal
      const todosLosProductos = await this.articuloManufacturadoRepository
        .createQueryBuilder('am')
        .select('am.id', 'id')
        .addSelect('am.denominacion', 'denominacion')
        .addSelect('am.precioVenta', 'precioVenta')
        .addSelect('am.costo', 'costo')
        .where('am.deleted_at IS NULL')
        .andWhere('am.id_sucursal = :sucursalId', { sucursalId })
        .orderBy('am.denominacion', 'ASC')
        .setParameters({ sucursalId })
        .getRawMany<ProductoSucursalRaw>();

      console.log(
        `[Ranking] Productos manufacturados encontrados:`,
        todosLosProductos.length,
      );

      // Mostrar detalles de los productos encontrados
      todosLosProductos.forEach((producto, index) => {
        console.log(
          `[Ranking] Producto ${index + 1}: ${producto.denominacion} (ID: ${producto.id})`,
        );
      });

      if (todosLosProductos.length === 0) {
        console.log(
          `[Ranking] ⚠️ No se encontraron productos manufacturados para la sucursal ${sucursalId}`,
        );
        return [];
      }

      // CONSULTA DE VENTAS: Obtener estadísticas de ventas para cada producto
      const ventasPorProducto = await this.articuloManufacturadoRepository
        .createQueryBuilder('am')
        .select('am.id', 'id')
        .addSelect('am.denominacion', 'denominacion')
        .addSelect('COALESCE(SUM(dp.cantidad), 0)', 'cantidadVendida')
        .addSelect('COALESCE(SUM(dp.subtotal), 0)', 'ventaTotal')
        .addSelect('COALESCE(SUM(dp.subtotalCosto), 0)', 'costoTotal')
        .leftJoin(
          'detalle_pedido',
          'dp',
          'dp.id_articulo_manufacturado = am.id',
        )
        .leftJoin('pedido', 'p', 'p.id = dp.id_pedido')
        .where('am.deleted_at IS NULL')
        .andWhere('am.id_sucursal = :sucursalId', { sucursalId })
        .andWhere('p.created_at BETWEEN :desde AND :hasta')
        .andWhere('p.deleted_at IS NULL')
        .andWhere('dp.deleted_at IS NULL')
        .andWhere('p.id_sucursal = :sucursalId')
        .groupBy('am.id, am.denominacion')
        .setParameters({ desde: desdeInicio, hasta: hastaFin, sucursalId })
        .getRawMany<VentaProductoRaw>();

      console.log(
        `[Ranking] Estadísticas de ventas encontradas:`,
        ventasPorProducto.length,
      );

      // Crear mapa de ventas
      const ventasMap = new Map<string, VentaResumen>();
      ventasPorProducto.forEach((item) => {
        ventasMap.set(item.id, {
          cantidadVendida: Number(item.cantidadVendida || 0),
          ventaTotal: Number(item.ventaTotal || 0),
          costoTotal: Number(item.costoTotal || 0),
          utilidadTotal:
            Number(item.ventaTotal || 0) - Number(item.costoTotal || 0),
        });
      });

      // Crear resultado final
      const resultadoCompleto = todosLosProductos.map((articulo) => {
        const ventas = ventasMap.get(articulo.id);

        return {
          id: articulo.id,
          denominacion: articulo.denominacion,
          cantidadVendida: ventas?.cantidadVendida || 0,
          precioVenta: Number(articulo.precioVenta || 0),
          costo: Number(articulo.costo || 0),
          ventaTotal: ventas?.ventaTotal || 0,
          costoTotal: ventas?.costoTotal || 0,
          utilidadTotal: ventas?.utilidadTotal || 0,
        };
      });

      console.log(
        `[Ranking] Resultado final: ${resultadoCompleto.length} productos`,
      );
      console.log(
        `[Ranking] Productos con ventas: ${resultadoCompleto.filter((p) => p.cantidadVendida > 0).length}`,
      );
      console.log(
        `[Ranking] Productos sin ventas: ${resultadoCompleto.filter((p) => p.cantidadVendida === 0).length}`,
      );

      // Ordenar por cantidad vendida (descendente), luego por nombre
      return resultadoCompleto.sort((a, b) => {
        if (b.cantidadVendida !== a.cantidadVendida) {
          return b.cantidadVendida - a.cantidadVendida;
        }
        return a.denominacion.localeCompare(b.denominacion);
      });
    } catch (error) {
      console.error('[Ranking] Error:', error);
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async getAllWithProductionCapacityBySucursal(
    sucursalId: string,
  ): Promise<any[]> {
    try {
      const articulos = await this.articuloManufacturadoRepository.find({
        where: {
          deletedAt: IsNull(),
          sucursal: { id: sucursalId },
        },
        relations: ['categoria'],
      });

      const result: any[] = [];
      for (const articulo of articulos) {
        const capacidadProduccion =
          await this.calculateProductionCapacityBySucursal(
            sucursalId,
            articulo.id,
          );
        result.push({ ...articulo, capacidadProduccion });
      }

      return result;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async calculateBatchProductionCapacityBySucursal(
    sucursalId: string,
    articulosManufacturadosIds: string[],
  ) {
    try {
      const productos: CapacidadProduccion[] = [];
      const errores: string[] = [];

      for (const id of articulosManufacturadosIds) {
        try {
          // Verificar que el artículo pertenece a la sucursal
          const articulo = await this.articuloManufacturadoRepository.findOne({
            where: {
              id,
              sucursal: { id: sucursalId },
            },
          });

          if (!articulo) {
            errores.push(
              `Artículo ${id} no encontrado en la sucursal ${sucursalId}`,
            );
            continue;
          }

          const capacidad = await this.calculateProductionCapacityBySucursal(
            sucursalId,
            id,
          );
          productos.push(capacidad);
        } catch (error) {
          errores.push(
            `Error calculando capacidad para ${id}: ${(error as Error).message}`,
          );
        }
      }

      return {
        sucursalId,
        productos,
        errores,
        resumen: {
          totalProductos: articulosManufacturadosIds.length,
          productosCalculados: productos.length,
          productosConErrores: errores.length,
        },
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async listManufacturadoCapacitySummary(sucursalId: string) {
    try {
      const articulos = await this.articuloManufacturadoRepository.find({
        where: { sucursal: { id: sucursalId }, deletedAt: IsNull() },
      });
      const items: any[] = [];
      let fabricables = 0;
      for (const art of articulos) {
        const cap = await this.calculateProductionCapacityBySucursal(
          sucursalId,
          art.id,
        );
        items.push({
          id: art.id,
          denominacion: art.denominacion,
          maxProduccion: cap.maxProduccion,
          puedeSerFabricado: cap.puedeSerFabricado,
          mensaje: cap.mensaje,
        });
        if (cap.puedeSerFabricado) fabricables++;
      }
      const total = items.length;
      return {
        total,
        fabricables,
        noFabricables: total - fabricables,
        porcentajeFabricable:
          total > 0 ? Number(((fabricables / total) * 100).toFixed(2)) : 0,
        items,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async simulateProductionBySucursal(
    sucursalId: string,
    productionPlan: { articuloManufacturadoId: string; cantidad: number }[],
  ) {
    try {
      const simulationResult: SimulacionProduccion = {
        viable: true,
        conflictos: [],
        stockResultante: new Map<string, StockResultante>(),
        productosProducidos: productionPlan.length,
      };

      // Crear un mapa de consumo de insumos total
      const totalConsumo = new Map<string, number>();

      // Calcular el consumo total de cada insumo
      for (const plan of productionPlan) {
        // Verificar que el artículo pertenece a la sucursal
        const articulo = await this.articuloManufacturadoRepository.findOne({
          where: {
            id: plan.articuloManufacturadoId,
            sucursal: { id: sucursalId },
          },
        });

        if (!articulo) {
          simulationResult.conflictos.push(
            `Artículo ${plan.articuloManufacturadoId} no encontrado en la sucursal ${sucursalId}`,
          );
          simulationResult.viable = false;
          continue;
        }

        const detalles = await this.detalleArticuloManufacturadoRepository.find(
          {
            where: {
              articuloManufacturado: { id: plan.articuloManufacturadoId },
            },
            relations: ['articuloInsumo'],
          },
        );

        for (const detalle of detalles) {
          const insumoId = detalle.articuloInsumo.id;
          const consumoTotal = detalle.cantidad * plan.cantidad;

          if (totalConsumo.has(insumoId)) {
            totalConsumo.set(
              insumoId,
              (totalConsumo.get(insumoId) || 0) + consumoTotal,
            );
          } else {
            totalConsumo.set(insumoId, consumoTotal);
          }
        }
      }

      // Verificar disponibilidad y calcular stock resultante (filtrado por sucursal)
      for (const [insumoId, consumo] of totalConsumo) {
        const insumo = await this.articuloInsumoRepository.findOne({
          where: {
            id: insumoId,
            sucursal: { id: sucursalId },
          },
        });

        if (!insumo) {
          simulationResult.conflictos.push(
            `Insumo ${insumoId} no encontrado en la sucursal ${sucursalId}`,
          );
          simulationResult.viable = false;
          continue;
        }

        const stockActual = insumo.stockActual || 0;
        const stockResultante = stockActual - consumo;

        if (stockResultante < 0) {
          simulationResult.conflictos.push(
            `${insumo.denominacion}: Stock insuficiente. Disponible: ${stockActual}, Requerido: ${consumo}`,
          );
          simulationResult.viable = false;
        }

        simulationResult.stockResultante.set(insumoId, {
          nombre: insumo.denominacion,
          stockActual,
          consumo,
          stockResultante: Math.max(0, stockResultante),
        });
      }

      return {
        sucursalId,
        viable: simulationResult.viable,
        conflictos: simulationResult.conflictos,
        stockResultante: Array.from(simulationResult.stockResultante.values()),
        productosProducidos: simulationResult.productosProducidos,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async findAllActiveBySucursal(
    sucursalId: string,
    nombre?: string,
    paginationDto?: PaginationDto,
  ): Promise<{
    data: ArticuloManufacturado[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const { page = 1, limit = 10 } = paginationDto || {};
      const skip = (page - 1) * limit;

      const queryBuilder = this.articuloManufacturadoRepository
        .createQueryBuilder('articulo')
        .leftJoinAndSelect('articulo.categoria', 'categoria')
        .where('articulo.deletedAt IS NULL')
        .andWhere('articulo.id_sucursal = :sucursalId', { sucursalId });

      if (nombre) {
        queryBuilder.andWhere('articulo.denominacion ILIKE :nombre', {
          nombre: `%${nombre}%`,
        });
      }

      const [data, total] = await queryBuilder
        .orderBy('articulo.denominacion', 'ASC')
        .skip(skip)
        .take(limit)
        .getManyAndCount();

      return {
        data,
        total,
        page,
        limit,
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async calculateProductionCapacityBySucursal(
    sucursalId: string,
    articuloManufacturadoId: string,
  ): Promise<CapacidadProduccion> {
    try {
      // Verificar que el artículo pertenece a la sucursal
      const articulo = await this.articuloManufacturadoRepository.findOne({
        where: {
          id: articuloManufacturadoId,
          sucursal: { id: sucursalId },
        },
        relations: ['categoria'],
      });

      if (!articulo) {
        throw new NotFoundException(
          `Artículo manufacturado ${articuloManufacturadoId} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      // Obtener los detalles de insumos
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: {
          articuloManufacturado: { id: articuloManufacturadoId },
        },
        relations: ['articuloInsumo', 'articuloInsumo.unidadMedida'],
      });

      if (!detalles || detalles.length === 0) {
        return {
          articuloManufacturadoId,
          nombre: articulo.denominacion,
          maxProduccion: 0,
          puedeSerFabricado: false,
          insumos: [],
          insumosLimitantes: [],
          mensaje: 'El artículo no tiene insumos definidos',
        };
      }

      const insumosProduccion: InsumoProduccion[] = [];
      let maxProduccionGlobal = Infinity;
      let puedeSerFabricado = true;

      for (const detalle of detalles) {
        // Verificar que el insumo pertenece a la misma sucursal
        const insumo = await this.articuloInsumoRepository.findOne({
          where: {
            id: detalle.articuloInsumo.id,
            sucursal: { id: sucursalId },
          },
          relations: ['unidadMedida'],
        });

        if (!insumo) {
          puedeSerFabricado = false;
          insumosProduccion.push({
            articuloInsumoId: detalle.articuloInsumo.id,
            nombre: detalle.articuloInsumo.denominacion,
            cantidadRequerida: detalle.cantidad,
            cantidadDisponible: 0,
            unidadMedida:
              detalle.articuloInsumo.unidadMedida?.denominacion || 'u',
            maxProduccionPorInsumo: 0,
            esLimitante: true,
          });
          continue;
        }

        const stockDisponible = insumo.stockActual || 0;
        const cantidadRequerida = detalle.cantidad;
        const maxProduccionPorInsumo =
          cantidadRequerida > 0
            ? Math.floor(stockDisponible / cantidadRequerida)
            : 0;

        if (maxProduccionPorInsumo < maxProduccionGlobal) {
          maxProduccionGlobal = maxProduccionPorInsumo;
        }

        if (stockDisponible < cantidadRequerida) {
          puedeSerFabricado = false;
        }

        insumosProduccion.push({
          articuloInsumoId: insumo.id,
          nombre: insumo.denominacion,
          cantidadRequerida,
          cantidadDisponible: stockDisponible,
          unidadMedida: insumo.unidadMedida?.denominacion || 'u',
          maxProduccionPorInsumo,
          esLimitante: maxProduccionPorInsumo === maxProduccionGlobal,
        });
      }

      const insumosLimitantes = insumosProduccion.filter((i) => i.esLimitante);
      const maxProduccion =
        maxProduccionGlobal === Infinity ? 0 : maxProduccionGlobal;

      return {
        articuloManufacturadoId,
        nombre: articulo.denominacion,
        maxProduccion,
        puedeSerFabricado: puedeSerFabricado && maxProduccion > 0,
        insumos: insumosProduccion,
        insumosLimitantes,
        mensaje: this.generateCapacityMessage(
          maxProduccion,
          puedeSerFabricado,
          insumosLimitantes,
        ),
      };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async getWithInsumosBySucursal(
    sucursalId: string,
    id: string,
  ): Promise<SerializerArticuloManufacturadoDto> {
    try {
      // Verificar que el artículo pertenece a la sucursal
      const articulo = await this.articuloManufacturadoRepository.findOne({
        where: {
          id,
          sucursal: { id: sucursalId },
        },
        relations: ['categoria'],
      });

      if (!articulo) {
        throw new NotFoundException(
          `Artículo manufacturado con ID ${id} no encontrado en la sucursal ${sucursalId}`,
        );
      }

      // Obtener detalles de insumos
      const detalles =
        await this.detalleArticuloManufacturadoService.getByIdArticuloManufacturado(
          id,
        );

      return { ...this.mapEntityToDto(articulo), detalles };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Método helper para generar mensajes de capacidad
  private generateCapacityMessage(
    maxProduccion: number,
    puedeSerFabricado: boolean,
    insumosLimitantes: InsumoProduccion[],
  ): string {
    if (maxProduccion === 0) {
      return 'No se puede producir por falta de insumos';
    }

    if (!puedeSerFabricado) {
      return 'Stock insuficiente para producir al menos una unidad';
    }

    if (insumosLimitantes.length > 0) {
      const limitanteNombres = insumosLimitantes
        .map((i) => i.nombre)
        .join(', ');
      return `Máximo ${maxProduccion} unidades. Limitado por: ${limitanteNombres}`;
    }

    return `Se pueden producir hasta ${maxProduccion} unidades`;
  }
}
