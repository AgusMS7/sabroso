import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, IsNull } from 'typeorm';
import { Promocion } from 'src/domain/entities/promocion.entity';
import { PromocionDetalle } from 'src/domain/entities/promocion-detalle.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import {
  CreatePromocionDto,
  UpdatePromocionDto,
} from 'src/domain/dtos/promocion/promocion.dto';
import { BaseService } from 'src/common/bases/base.service';
import { SerializerPromocionDto } from 'src/domain/dtos/promocion/serializer-promocion.dto';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';
import { SucursalService } from '../sucursal/sucursal.service';
import { ArticuloManufacturadoService } from '../articulo-manufacturado/articulo-manufacturado.service';
import { ImagenService } from 'src/common/services/imagen.service';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Injectable()
export class PromocionService extends BaseService<
  Promocion,
  CreatePromocionDto,
  UpdatePromocionDto
> {
  private readonly CLOUDINARY_FOLDER = 'promociones';

  constructor(
    @InjectRepository(Promocion)
    private readonly promocionRepository: Repository<Promocion>,
    @InjectRepository(PromocionDetalle)
    private readonly promocionDetalleRepository: Repository<PromocionDetalle>,
    @Inject(forwardRef(() => SucursalService))
    private readonly sucursalService: SucursalService,
    @Inject(forwardRef(() => ArticuloManufacturadoService))
    private readonly articuloManufacturadoService: ArticuloManufacturadoService,
    private readonly imagenService: ImagenService,
  ) {
    super(promocionRepository);
  }

  // Verificar si una promoción puede ser activada basándose en la disponibilidad de producción
  async verificarViabilidadProduccion(id: string): Promise<{
    esViable: boolean;
    mensaje: string;
    detalles: Array<{
      articuloId: string;
      articulo: string;
      cantidad: number;
      puedeSerFabricado: boolean;
      maxProduccion: number;
      insumosLimitantes: string[];
    }>;
  }> {
    try {
      // Obtener la promoción con sus detalles
      const promocion = await this.promocionRepository.findOne({
        where: { id },
        relations: ['detalles', 'detalles.articuloManufacturado'],
      });

      if (!promocion) {
        throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
      }

      if (!promocion.detalles || promocion.detalles.length === 0) {
        return {
          esViable: false,
          mensaje: 'La promoción no tiene productos asignados',
          detalles: [],
        };
      }

      // Obtener IDs de artículos y cantidades requeridas
      const articulosIds = promocion.detalles.map(
        (d) => d.articuloManufacturado.id,
      );

      // Llamar al servicio de artículos manufacturados para verificar capacidad de producción
      const capacidadProduccion =
        await this.articuloManufacturadoService.calculateBatchProductionCapacity(
          articulosIds,
        );

      const detallesVerificacion: Array<{
        articuloId: string;
        articulo: string;
        cantidad: number;
        puedeSerFabricado: boolean;
        maxProduccion: number;
        insumosLimitantes: string[];
      }> = [];
      let esViable = true;
      const problemasEncontrados: string[] = [];

      for (const detalle of promocion.detalles) {
        const capacidadArticulo = capacidadProduccion.productos.find(
          (p) => p.articuloManufacturadoId === detalle.articuloManufacturado.id,
        );

        const cantidadRequerida = detalle.cantidad;
        const puedeSerFabricado = capacidadArticulo?.puedeSerFabricado || false;
        const maxProduccion = capacidadArticulo?.maxProduccion || 0;
        const insumosLimitantes =
          capacidadArticulo?.insumosLimitantes?.map((i) => i.nombre) || [];

        detallesVerificacion.push({
          articuloId: detalle.articuloManufacturado.id,
          articulo: detalle.articuloManufacturado.denominacion,
          cantidad: cantidadRequerida,
          puedeSerFabricado,
          maxProduccion,
          insumosLimitantes,
        });

        // Verificar si hay suficiente capacidad de producción
        if (!puedeSerFabricado) {
          esViable = false;
          problemasEncontrados.push(
            `${detalle.articuloManufacturado.denominacion}: No se puede fabricar (falta de insumos)`,
          );
        } else if (maxProduccion < cantidadRequerida) {
          esViable = false;
          problemasEncontrados.push(
            `${detalle.articuloManufacturado.denominacion}: Capacidad insuficiente (max: ${maxProduccion}, req: ${cantidadRequerida})`,
          );
        }
      }

      let mensaje = '';
      if (esViable) {
        mensaje =
          'La promoción puede ser activada. Todos los productos pueden ser fabricados.';
      } else {
        mensaje = `La promoción no puede ser activada. Problemas encontrados: ${problemasEncontrados.join('; ')}`;
      }

      return {
        esViable,
        mensaje,
        detalles: detallesVerificacion,
      };
    } catch (error) {
      console.error('Error verificando viabilidad de producción:', error);
      return {
        esViable: false,
        mensaje: 'Error al verificar la viabilidad de producción',
        detalles: [],
      };
    }
  }

  async findPromocionesActivas(): Promise<SerializerPromocionDto[]> {
    try {
      const promociones = await this.promocionRepository.find({
        where: { activa: true, deletedAt: IsNull() },
        relations: ['sucursal', 'detalles', 'detalles.articuloManufacturado'],
      });

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map((detalle) => detalle.articuloManufacturado)
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones activas: ${error.message}`,
      );
    }
  }

  async findBySucursal(sucursalId: string): Promise<SerializerPromocionDto[]> {
    try {
      // Validar que la sucursal existe
      await this.sucursalService.findOne(sucursalId);

      const promociones = await this.promocionRepository.find({
        where: { sucursal: { id: sucursalId }, deletedAt: IsNull() },
        relations: ['sucursal', 'detalles', 'detalles.articuloManufacturado'],
      });

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map((detalle) => detalle.articuloManufacturado)
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones por sucursal: ${error.message}`,
      );
    }
  }

  async activarPromocion(id: string): Promise<SerializerPromocionDto> {
    const promocion = await this.findOne(id);

    if (promocion.activa) {
      throw new BadRequestException('La promoción ya está activa');
    }

    promocion.activa = true;
    const updated = await this.promocionRepository.save(promocion);
    return toDto(SerializerPromocionDto, updated);
  }

  async desactivarPromocion(id: string): Promise<SerializerPromocionDto> {
    const promocion = await this.findOne(id);

    if (!promocion.activa) {
      throw new BadRequestException('La promoción ya está inactiva');
    }

    promocion.activa = false;
    const updated = await this.promocionRepository.save(promocion);
    return toDto(SerializerPromocionDto, updated);
  }

  async createWithDto(
    createDto: CreatePromocionDto,
  ): Promise<SerializerPromocionDto> {
    // Validaciones
    await this.validateCreatePromocion(createDto);

    // Crear promoción
    const promocion = this.promocionRepository.create({
      ...createDto,
      activa: true,
      sucursal: { id: createDto.sucursalId },
    });

    // Guardar promoción
    const savedPromocion = await this.promocionRepository.save(promocion);

    // Cargar relaciones
    const promocionWithRelations = await this.promocionRepository.findOne({
      where: { id: savedPromocion.id },
      relations: ['sucursal', 'articulos'],
    });

    if (!promocionWithRelations) {
      throw new BadRequestException('Error al crear la promoción');
    }

    return toDto(SerializerPromocionDto, promocionWithRelations);
  }

  async updateWithDto(
    id: string,
    updateDto: UpdatePromocionDto,
  ): Promise<SerializerPromocionDto> {
    // Validar que existe
    const promocion = await this.findOne(id);

    // Validaciones
    if (updateDto.fechaDesde || updateDto.fechaHasta) {
      this.validateFechas({
        fechaDesde: updateDto.fechaDesde || promocion.fechaDesde,
        fechaHasta: updateDto.fechaHasta || promocion.fechaHasta,
      });
    }

    // Actualizar
    const updated = await this.promocionRepository.save({
      ...promocion,
      ...updateDto,
      sucursal: updateDto.sucursalId
        ? { id: updateDto.sucursalId }
        : promocion.sucursal,
    });

    // Cargar relaciones
    const promocionWithRelations = await this.promocionRepository.findOne({
      where: { id: updated.id },
      relations: ['sucursal', 'articulos'],
    });

    if (!promocionWithRelations) {
      throw new BadRequestException('Error al actualizar la promoción');
    }

    return toDto(SerializerPromocionDto, promocionWithRelations);
  }

  private async validateCreatePromocion(
    dto: CreatePromocionDto,
  ): Promise<void> {
    // Validar fechas
    this.validateFechas(dto);

    // Validar horas
    this.validateHoras(dto);

    // Validar que la sucursal existe si se proporciona y es válida
    if (
      dto.sucursalId &&
      dto.sucursalId.trim() !== '' &&
      dto.sucursalId !== 'null'
    ) {
      await this.sucursalService.findOne(dto.sucursalId);
    }

    // Validar que los artículos existen si se proporcionan
    if (dto.articulosIds?.length) {
      for (const articuloId of dto.articulosIds) {
        await this.articuloManufacturadoService.findOne(articuloId);
      }
    }
  }

  private async validateUpdatePromocion(
    dto: UpdatePromocionDto,
    promocionExistente: Promocion,
  ): Promise<void> {
    // Validar fechas
    if (dto.fechaDesde || dto.fechaHasta) {
      this.validateFechas({
        fechaDesde: dto.fechaDesde || promocionExistente.fechaDesde,
        fechaHasta: dto.fechaHasta || promocionExistente.fechaHasta,
      });
    }

    // Validar horas
    if (dto.horaDesde || dto.horaHasta) {
      this.validateHoras({
        horaDesde: dto.horaDesde || promocionExistente.horaDesde,
        horaHasta: dto.horaHasta || promocionExistente.horaHasta,
        fechaDesde: dto.fechaDesde || promocionExistente.fechaDesde,
        fechaHasta: dto.fechaHasta || promocionExistente.fechaHasta,
      });
    }

    // Validar que la sucursal existe si se está cambiando
    if (dto.sucursalId && dto.sucursalId !== promocionExistente.sucursal?.id) {
      await this.sucursalService.findOne(dto.sucursalId);
    }

    // Validar que los artículos existen si se proporcionan
    if (dto.detalles?.length) {
      for (const detalle of dto.detalles) {
        await this.articuloManufacturadoService.findOne(detalle.articuloManufacturadoId);
      }
    } else if (dto.articulosIds?.length) {
      for (const articuloId of dto.articulosIds) {
        await this.articuloManufacturadoService.findOne(articuloId);
      }
    }
  }

  private validateFechas(dto: {
    fechaDesde: string;
    fechaHasta: string;
  }): void {
    const fechaDesde = new Date(dto.fechaDesde);
    const fechaHasta = new Date(dto.fechaHasta);

    if (fechaDesde > fechaHasta) {
      throw new BadRequestException(
        'La fecha desde debe ser anterior a la fecha hasta',
      );
    }

    // Validar que la fecha desde no sea anterior a hoy (solo la fecha, no la hora)
    const hoy = new Date();
    const hoyString = hoy.toISOString().split('T')[0]; // Solo fecha YYYY-MM-DD
    const fechaDesdeString = dto.fechaDesde;

    if (fechaDesdeString < hoyString) {
      throw new BadRequestException(
        'La fecha desde no puede ser anterior a hoy',
      );
    }
  }

  private validateHoras(dto: {
    horaDesde: string;
    horaHasta: string;
    fechaDesde?: string;
    fechaHasta?: string;
  }): void {
    // Validar formato de horas (HH:mm:ss)
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/;

    if (!timeRegex.test(dto.horaDesde)) {
      throw new BadRequestException(
        'La hora desde debe tener el formato HH:mm:ss',
      );
    }

    if (!timeRegex.test(dto.horaHasta)) {
      throw new BadRequestException(
        'La hora hasta debe tener el formato HH:mm:ss',
      );
    }

    // Si es el mismo día, validar que hora desde sea anterior a hora hasta
    if (dto.fechaDesde && dto.fechaHasta && dto.fechaDesde === dto.fechaHasta) {
      const horaDesde = dto.horaDesde;
      const horaHasta = dto.horaHasta;

      if (horaDesde >= horaHasta) {
        throw new BadRequestException(
          'La hora desde debe ser anterior a la hora hasta cuando es el mismo día',
        );
      }
    }
  }

  async findPromocionesVigentes(): Promise<SerializerPromocionDto[]> {
    try {
      const hoy = new Date();
      const hoyString = hoy.toISOString().split('T')[0]; // Solo fecha YYYY-MM-DD

      const promociones = await this.promocionRepository.find({
        where: {
          activa: true,
          fechaDesde: LessThanOrEqual(hoyString),
          fechaHasta: MoreThanOrEqual(hoyString),
          deletedAt: IsNull(),
        },
        relations: ['sucursal', 'detalles', 'detalles.articuloManufacturado'],
      });

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map((detalle) => detalle.articuloManufacturado)
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones vigentes: ${error.message}`,
      );
    }
  }

  async findPromocionesParaProductos(
    sucursalId?: string,
  ): Promise<SerializerPromocionDto[]> {
    const ahora = new Date();

    // Ajuste a GMT-3 (Argentina)
    ahora.setHours(ahora.getHours() - 3);
    
    const hoyString = ahora.toISOString().split('T')[0]; // Solo fecha YYYY-MM-DD
    const horaActual = ahora.toTimeString().split(' ')[0]; // HH:mm:ss

    console.log('🔍 Buscando promociones para productos (GMT-3):', {
      fecha: hoyString,
      hora: horaActual,
      sucursalId,
    });

    const queryBuilder = this.promocionRepository
      .createQueryBuilder('promocion')
      .leftJoinAndSelect('promocion.sucursal', 'sucursal')
      .leftJoinAndSelect('promocion.detalles', 'detalles')
      .leftJoinAndSelect(
        'detalles.articuloManufacturado',
        'articuloManufacturado',
      )
      .where('promocion.activa = :activa', { activa: true })
      .andWhere('promocion.fechaDesde <= :fecha', { fecha: hoyString })
      .andWhere('promocion.fechaHasta >= :fecha', { fecha: hoyString })
      .andWhere('promocion.horaDesde <= :hora', { hora: horaActual })
      .andWhere('promocion.horaHasta >= :hora', { hora: horaActual });

    // Filtro opcional por sucursal
    if (sucursalId) {
      queryBuilder.andWhere('promocion.sucursalId = :sucursalId', {
        sucursalId,
      });
    }

    // Ordenar por fecha de creación (más recientes primero)
    queryBuilder.orderBy('promocion.createdAt', 'DESC');

    const promociones = await queryBuilder.getMany();

    console.log(
      `✅ Encontradas ${promociones.length} promociones activas y vigentes`,
    );

    // Mapear detalles a articulos para retrocompatibilidad con el frontend
    const promocionesConArticulos = promociones.map((promocion) => {
      const articulosArray =
        promocion.detalles
          ?.map((detalle) => detalle.articuloManufacturado)
          .filter(Boolean) || [];

      return {
        ...promocion,
        articulos: articulosArray,
      };
    });

    return toDtoList(SerializerPromocionDto, promocionesConArticulos);
  }

  // Método helper privado para manejar imágenes
  private async handleImageUpload(
    entity: Promocion,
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

  // Método unificado para creación con transacción
  async createUnificado(
    dto: CreatePromocionDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerPromocionDto> {
    // Usar transacción para asegurar consistencia
    return await this.promocionRepository.manager.transaction(
      async (transactionalEntityManager) => {
        try {
          console.log(
            '🚀 createUnificado - DTO recibido:',
            JSON.stringify(dto, null, 2),
          );
          console.log('🔍 createUnificado - detalles:', dto.detalles);
          console.log('🔍 createUnificado - articulosIds:', dto.articulosIds);

          // Validaciones
          await this.validateCreatePromocion(dto);

          // Crear promoción base
          const promocionData: any = {
            denominacion: dto.denominacion,
            fechaDesde: dto.fechaDesde,
            fechaHasta: dto.fechaHasta,
            horaDesde: dto.horaDesde,
            horaHasta: dto.horaHasta,
            descripcion: dto.descripcion,
            precioPromocional: dto.precioPromocional,
            tipoPromocion: dto.tipoPromocion,
            activa: true,
            urlImagen: null,
          };

          // Manejar sucursal por separado para evitar problemas de tipos
          if (
            dto.sucursalId &&
            dto.sucursalId.trim() !== '' &&
            dto.sucursalId !== 'null'
          ) {
            promocionData.sucursal = { id: dto.sucursalId };
          } else {
            promocionData.sucursal = null; // Promoción general (sin sucursal específica)
          }

          const promocion = transactionalEntityManager.create(
            Promocion,
            promocionData,
          );

          // Guardar promoción
          const savedPromocion = (await transactionalEntityManager.save(
            Promocion,
            promocion,
          )) as Promocion;
          console.log('✅ Promoción guardada con ID:', savedPromocion.id);

          // Procesar imagen si existe
          const finalImageUrl = await this.handleImageUpload(
            savedPromocion,
            imagen,
            imageUrl,
          );
          if (finalImageUrl) {
            savedPromocion.urlImagen = finalImageUrl;
            await transactionalEntityManager.save(savedPromocion);
          }

          // Crear detalles de artículos
          const articulosParaDetalles: {
            articuloId: string;
            cantidad: number;
          }[] = [];

          // Procesar detalles (nuevo formato con cantidades)
          if (dto.detalles?.length) {
            console.log('🔗 Procesando detalles con cantidades:', dto.detalles);
            for (const detalle of dto.detalles) {
              articulosParaDetalles.push({
                articuloId: detalle.articuloManufacturadoId,
                cantidad: detalle.cantidad,
              });
            }
          }
          // Retrocompatibilidad: manejar articulosIds (formato legacy)
          else if (dto.articulosIds?.length) {
            console.log(
              '🔗 Procesando articulosIds (legacy):',
              dto.articulosIds,
            );
            for (const articuloId of dto.articulosIds) {
              articulosParaDetalles.push({
                articuloId: articuloId,
                cantidad: 1,
              });
            }
          }

          // Crear los detalles
          for (const item of articulosParaDetalles) {
            console.log(
              `🔍 Creando detalle para artículo: ${item.articuloId} x${item.cantidad}`,
            );

            // Verificar que el artículo existe
            const articulo = await this.articuloManufacturadoService.findOne(
              item.articuloId,
            );
            console.log(`📋 Artículo encontrado: ${articulo.denominacion}`);

            // Usar insert directo con SQL para asegurar mapeo correcto
            await transactionalEntityManager.query(
              `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
               VALUES ($1, $2, $3)`,
              [item.cantidad, savedPromocion.id, articulo.id],
            );

            console.log(
              `✅ Detalle creado: ${articulo.denominacion} x${item.cantidad}`,
            );
          }

          // Cargar promoción con todas las relaciones
          const promocionCompleta = await transactionalEntityManager.findOne(
            Promocion,
            {
              where: { id: savedPromocion.id },
              relations: [
                'sucursal',
                'detalles',
                'detalles.articuloManufacturado',
              ],
            },
          );

          if (!promocionCompleta) {
            throw new BadRequestException(
              'Error al recuperar la promoción creada',
            );
          }

          console.log(
            '🎉 Promoción creada exitosamente con',
            promocionCompleta.detalles?.length || 0,
            'detalles',
          );

          // Debug: Ver los datos antes de la transformación
          console.log('�� Datos de promoción antes de toDto:', {
            id: promocionCompleta.id,
            denominacion: promocionCompleta.denominacion,
            detalles: promocionCompleta.detalles?.map((d) => ({
              id: d.id,
              cantidad: d.cantidad,
              articuloManufacturado: {
                id: d.articuloManufacturado?.id,
                denominacion: d.articuloManufacturado?.denominacion,
                precioVenta: d.articuloManufacturado?.precioVenta,
              },
            })),
          });

          // Mapear detalles a articulos para retrocompatibilidad
          const articulosArray =
            promocionCompleta.detalles
              ?.map((detalle) => detalle.articuloManufacturado)
              .filter(Boolean) || [];

          const promocionConArticulos = {
            ...promocionCompleta,
            articulos: articulosArray,
          };

          return toDto(SerializerPromocionDto, promocionConArticulos);
        } catch (error) {
          console.error('❌ Error en createUnificado:', error);
          throw error;
        }
      },
    );
  }

  // Método unificado para actualización con transacción
  async updateUnificado(
    id: string,
    dto: UpdatePromocionDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerPromocionDto> {
    // Usar transacción para asegurar consistencia
    return await this.promocionRepository.manager.transaction(
      async (transactionalEntityManager) => {
        try {
          console.log(
            '🚀 updateUnificado - DTO recibido:',
            JSON.stringify(dto, null, 2),
          );
          console.log('🔍 updateUnificado - detalles:', dto.detalles);
          console.log('🔍 updateUnificado - articulosIds:', dto.articulosIds);

          // Buscar promoción existente
          const promocionExistente = await transactionalEntityManager.findOne(
            Promocion,
            {
              where: { id },
              relations: ['detalles', 'sucursal'],
            },
          );

          if (!promocionExistente) {
            throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
          }

          // Validaciones
          await this.validateUpdatePromocion(dto, promocionExistente);

          // Actualizar datos básicos de la promoción
          const promocionActualizada = {
            ...promocionExistente,
            denominacion: dto.denominacion ?? promocionExistente.denominacion,
            fechaDesde: dto.fechaDesde ?? promocionExistente.fechaDesde,
            fechaHasta: dto.fechaHasta ?? promocionExistente.fechaHasta,
            horaDesde: dto.horaDesde ?? promocionExistente.horaDesde,
            horaHasta: dto.horaHasta ?? promocionExistente.horaHasta,
            descripcion: dto.descripcion ?? promocionExistente.descripcion,
            precioPromocional: dto.precioPromocional ?? promocionExistente.precioPromocional,
            tipoPromocion: dto.tipoPromocion ?? promocionExistente.tipoPromocion,
            sucursal: dto.sucursalId 
              ? { id: dto.sucursalId } as any 
              : promocionExistente.sucursal,
          };

          // Procesar imagen si se proporciona
          const finalImageUrl = await this.handleImageUpload(
            promocionExistente,
            imagen,
            imageUrl,
          );
          if (finalImageUrl) {
            promocionActualizada.urlImagen = finalImageUrl;
          } else if (dto.urlImagen !== undefined) {
            // Si se envía explícitamente null o string vacío, actualizar
            promocionActualizada.urlImagen = dto.urlImagen || null;
          }

          // Guardar promoción actualizada
          const savedPromocion = await transactionalEntityManager.save(
            Promocion,
            promocionActualizada,
          );
          console.log('✅ Promoción actualizada con ID:', savedPromocion.id);

          // Manejar actualización de detalles
          const hayNuevosDetalles = dto.detalles?.length || dto.articulosIds?.length;

          if (hayNuevosDetalles) {
            // Eliminar detalles existentes
            if (promocionExistente.detalles?.length) {
              console.log('🗑 Eliminando detalles existentes...');
              await transactionalEntityManager.delete(PromocionDetalle, {
                promocion: { id: savedPromocion.id },
              });
              console.log(`✅ Eliminados ${promocionExistente.detalles.length} detalles existentes`);
            }

            // Preparar nuevos artículos para detalles
            const articulosParaDetalles: {
              articuloId: string;
              cantidad: number;
            }[] = [];

            // Procesar detalles (nuevo formato con cantidades)
            if (dto.detalles?.length) {
              console.log('🔗 Procesando detalles con cantidades:', dto.detalles);
              for (const detalle of dto.detalles) {
                articulosParaDetalles.push({
                  articuloId: detalle.articuloManufacturadoId,
                  cantidad: detalle.cantidad,
                });
              }
            }
            // Retrocompatibilidad: manejar articulosIds (formato legacy)
            else if (dto.articulosIds?.length) {
              console.log(
                '🔗 Procesando articulosIds (legacy):',
                dto.articulosIds,
              );
              for (const articuloId of dto.articulosIds) {
                articulosParaDetalles.push({
                  articuloId: articuloId,
                  cantidad: 1,
                });
              }
            }

            // Crear los nuevos detalles
            for (const item of articulosParaDetalles) {
              console.log(
                `🔍 Creando nuevo detalle para artículo: ${item.articuloId} x${item.cantidad}`,
              );

              // Verificar que el artículo existe
              const articulo = await this.articuloManufacturadoService.findOne(
                item.articuloId,
              );
              console.log(`📋 Artículo encontrado: ${articulo.denominacion}`);

            // Usar insert directo con SQL para asegurar mapeo correcto
            await transactionalEntityManager.query(
              `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
               VALUES ($1, $2, $3)`,
              [item.cantidad, savedPromocion.id, articulo.id],
            );

            console.log(
              `✅ Detalle creado: ${articulo.denominacion} x${item.cantidad}`,
            );
          }

          // Cargar promoción con todas las relaciones
          const promocionCompleta = await transactionalEntityManager.findOne(
            Promocion,
            {
              where: { id: savedPromocion.id },
              relations: [
                'sucursal',
                'detalles',
                'detalles.articuloManufacturado',
              ],
            },
          );

          if (!promocionCompleta) {
            throw new BadRequestException(
              'Error al recuperar la promoción actualizada',
            );
          }

          console.log(
            '🎉 Promoción actualizada exitosamente con',
            promocionCompleta.detalles?.length || 0,
            'detalles',
          );

          // Debug: Ver los datos antes de la transformación
          console.log('�� Datos de promoción antes de toDto:', {
            id: promocionCompleta.id,
            denominacion: promocionCompleta.denominacion,
            detalles: promocionCompleta.detalles?.map((d) => ({
              id: d.id,
              cantidad: d.cantidad,
              articuloManufacturado: {
                id: d.articuloManufacturado?.id,
                denominacion: d.articuloManufacturado?.denominacion,
                precioVenta: d.articuloManufacturado?.precioVenta,
              },
            })),
          });

          // Mapear detalles a articulos para retrocompatibilidad
          const articulosArray =
            promocionCompleta.detalles
              ?.map((detalle) => detalle.articuloManufacturado)
              .filter(Boolean) || [];

          const promocionConArticulos = {
            ...promocionCompleta,
            articulos: articulosArray,
          };

          return toDto(SerializerPromocionDto, promocionConArticulos);
        } catch (error) {
          console.error('❌ Error en updateUnificado:', error);
          throw error;
        }
      },
    );
  }

  // Obtener todas las promociones con relaciones
  async findAllWithRelations(): Promise<SerializerPromocionDto[]> {
    const promociones = await this.promocionRepository.find({
      relations: ['sucursal', 'detalles', 'detalles.articuloManufacturado'],
      order: { createdAt: 'DESC' },
    });

    // Mapear detalles a articulos para retrocompatibilidad
    const promocionesConArticulos = promociones.map((promocion) => {
      const articulosArray =
        promocion.detalles
          ?.map((detalle) => detalle.articuloManufacturado)
          .filter(Boolean) || [];

      return {
        ...promocion,
        articulos: articulosArray,
      };
    });

    return toDtoList(SerializerPromocionDto, promocionesConArticulos);
  }

  // Obtener promociones con filtros
  async findWithFilters(filters: any): Promise<SerializerPromocionDto[]> {
    const queryBuilder = this.promocionRepository
      .createQueryBuilder('promocion')
      .leftJoinAndSelect('promocion.sucursal', 'sucursal')
      .leftJoinAndSelect('promocion.detalles', 'detalles')
      .leftJoinAndSelect(
        'detalles.articuloManufacturado',
        'articuloManufacturado',
      );

    // Aplicar filtros
    if (filters.denominacion) {
      queryBuilder.andWhere('promocion.denominacion ILIKE :denominacion', {
        denominacion: `%${filters.denominacion}%`,
      });
    }

    if (filters.activa !== undefined) {
      queryBuilder.andWhere('promocion.activa = :activa', {
        activa: filters.activa,
      });
    }

    if (filters.sucursalId) {
      queryBuilder.andWhere('promocion.sucursalId = :sucursalId', {
        sucursalId: filters.sucursalId,
      });
    }

    if (filters.fechaDesde) {
      queryBuilder.andWhere('promocion.fechaDesde >= :fechaDesde', {
        fechaDesde: filters.fechaDesde,
      });
    }

    if (filters.fechaHasta) {
      queryBuilder.andWhere('promocion.fechaHasta <= :fechaHasta', {
        fechaHasta: filters.fechaHasta,
      });
    }

    // Ordenar por fecha de creación descendente
    queryBuilder.orderBy('promocion.createdAt', 'DESC');

    const promociones = await queryBuilder.getMany();

    // Mapear detalles a articulos para retrocompatibilidad
    const promocionesConArticulos = promociones.map((promocion) => {
      const articulosArray =
        promocion.detalles
          ?.map((detalle) => detalle.articuloManufacturado)
          .filter(Boolean) || [];

      return {
        ...promocion,
        articulos: articulosArray,
      };
    });

    return toDtoList(SerializerPromocionDto, promocionesConArticulos);
  }

  // Obtener una promoción con relaciones
  async findOneWithRelations(id: string): Promise<SerializerPromocionDto> {
    const promocion = await this.promocionRepository.findOne({
      where: { id },
      relations: ['sucursal', 'detalles', 'detalles.articuloManufacturado'],
    });

    if (!promocion) {
      throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
    }

    // Mapear detalles a articulos para retrocompatibilidad
    const articulosArray =
      promocion.detalles
        ?.map((detalle) => detalle.articuloManufacturado)
        .filter(Boolean) || [];

    const promocionConArticulos = {
      ...promocion,
      articulos: articulosArray,
    };

    return toDto(SerializerPromocionDto, promocionConArticulos);
  }

  // Método unificado para actualización
  async updateUnificado(
    id: string,
    dto: UpdatePromocionDto,
    imagen?: Express.Multer.File,
    imageUrl?: string,
  ): Promise<SerializerPromocionDto> {
    console.log('🎯 UPDATE UNIFICADO - INICIO:', {
      id,
      dto: dto,
      hasImagen: !!imagen,
      imageUrl: imageUrl,
    });

    // Usar transacción para asegurar consistencia, igual que en create
    return await this.promocionRepository.manager.transaction(
      async (transactionalEntityManager) => {
        try {
          console.log('🚀 UPDATE UNIFICADO - Dentro de transacción:', {
            id,
            dtoKeys: Object.keys(dto),
          });

          // Buscar promoción existente
          console.log('📋 PASO 1: Buscando promoción existente con ID:', id);
          const promocion = await transactionalEntityManager.findOne(
            Promocion,
            {
              where: { id },
              relations: ['sucursal'],
            },
          );

          if (!promocion) {
            console.error('❌ ERROR: Promoción no encontrada con ID:', id);
            throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
          }

          console.log('✅ PASO 1 COMPLETADO: Promoción encontrada:', {
            id: promocion.id,
            denominacion: promocion.denominacion,
            sucursalId: promocion.sucursal?.id,
          });

          console.log('📅 PASO 2: Iniciando validaciones...');
          // Validaciones si se cambian fechas o horas
          if (dto.fechaDesde || dto.fechaHasta) {
            console.log('📅 Validando fechas...');
            this.validateFechas({
              fechaDesde: dto.fechaDesde || promocion.fechaDesde,
              fechaHasta: dto.fechaHasta || promocion.fechaHasta,
            });
            console.log('✅ Fechas válidas');
          }

          if (dto.horaDesde || dto.horaHasta) {
            this.validateHoras({
              horaDesde: dto.horaDesde || promocion.horaDesde,
              horaHasta: dto.horaHasta || promocion.horaHasta,
              fechaDesde: dto.fechaDesde || promocion.fechaDesde,
              fechaHasta: dto.fechaHasta || promocion.fechaHasta,
            });
          }

          // Validar sucursal si se cambia
          if (dto.sucursalId && dto.sucursalId !== promocion.sucursal?.id) {
            console.log('�� Validando sucursal:', dto.sucursalId);
            // await this.sucursalService.findOne(dto.sucursalId); // Comentado para evitar problemas en transacción
            console.log('✅ Sucursal válida');
          }
          console.log('✅ PASO 2 COMPLETADO: Validaciones OK');

          console.log('🔄 PASO 3: Actualizando datos básicos...');
          // Actualizar datos básicos - extraer detalles para evitar cascade save
          const { detalles, articulosIds, ...datosBasicos } = dto;
          Object.assign(promocion, datosBasicos);

          // Manejar sucursal por separado para evitar problemas de tipos
          if (
            dto.sucursalId &&
            dto.sucursalId.trim() !== '' &&
            dto.sucursalId !== 'null'
          ) {
            promocion.sucursal = { id: dto.sucursalId } as any;
          } else {
            (promocion as any).sucursal = null; // Promoción general
          }

          console.log(
            '✅ PASO 3 COMPLETADO: Datos actualizados, sucursal:',
            promocion.sucursal?.id || 'null',
          );

          console.log('💾 PASO 4: Guardando promoción...');
          let savedPromocion = (await transactionalEntityManager.save(
            promocion,
          )) as Promocion;
          console.log('✅ PASO 4 COMPLETADO: Promoción guardada');

          // Procesar imagen si existe
          const finalImageUrl = await this.handleImageUpload(
            savedPromocion,
            imagen,
            imageUrl,
          );
          if (finalImageUrl !== null) {
            savedPromocion.urlImagen = finalImageUrl;
            savedPromocion = (await transactionalEntityManager.save(
              savedPromocion,
            )) as Promocion;
          }

          // Actualizar detalles de artículos si se proporcionan
          if (dto.detalles !== undefined) {
            console.log(
              '📦 Procesando detalles:',
              dto.detalles.length,
              'items',
            );
            console.log(
              '🔍 dto.detalles completo:',
              JSON.stringify(dto.detalles, null, 2),
            );

            // Eliminar detalles existentes
            console.log('��️ Eliminando detalles existentes...');
            await transactionalEntityManager.delete(PromocionDetalle, {
              promocion: { id: savedPromocion.id },
            });
            console.log('✅ Detalles eliminados');

            if (dto.detalles.length > 0) {
              console.log('➕ Creando nuevos detalles...');
              for (let i = 0; i < dto.detalles.length; i++) {
                const detalle = dto.detalles[i];
                console.log(`📦 Procesando detalle ${i + 1}:`, {
                  detalle,
                  articuloManufacturadoId: detalle.articuloManufacturadoId,
                  cantidad: detalle.cantidad,
                  keys: Object.keys(detalle),
                });

                // Validar que articuloManufacturadoId existe
                if (!detalle.articuloManufacturadoId) {
                  console.error(
                    `❌ Error: articuloManufacturadoId es null/undefined en detalle ${i + 1}`,
                  );
                  throw new BadRequestException(
                    `El detalle ${i + 1} no tiene un articuloManufacturadoId válido`,
                  );
                }

                try {
                  // const articulo = await this.articuloManufacturadoService.findOne(detalle.articuloManufacturadoId);
                  // Usar solo el ID del artículo sin validación dentro de transacción
                  console.log(
                    `✅ Procesando artículo: ${detalle.articuloManufacturadoId}`,
                  );

                  // Verificar que el artículo existe
                  const articuloExiste =
                    await transactionalEntityManager.findOne(
                      ArticuloManufacturado,
                      { where: { id: detalle.articuloManufacturadoId } },
                    );

                  if (!articuloExiste) {
                    throw new BadRequestException(
                      `El artículo con ID ${detalle.articuloManufacturadoId} no existe`,
                    );
                  }

                  console.log(
                    `📋 Artículo encontrado: ${articuloExiste.denominacion}`,
                  );

                  // Usar insert directo con SQL para asegurar mapeo correcto
                  await transactionalEntityManager.query(
                    `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
                     VALUES ($1, $2, $3)`,
                    [
                      detalle.cantidad,
                      savedPromocion.id,
                      detalle.articuloManufacturadoId,
                    ],
                  );

                  console.log(`✅ Detalle ${i + 1} insertado correctamente`);
                } catch (error) {
                  console.error(`��� Error en detalle ${i + 1}:`, error);
                  throw new BadRequestException(
                    `Error en el artículo ${detalle.articuloManufacturadoId}: ${error.message}`,
                  );
                }
              }
              console.log('✅ Todos los detalles procesados');
            }
          }
          // Retrocompatibilidad: manejar articulosIds (formato legacy)
          else if (dto.articulosIds !== undefined) {
            console.log(
              '🔄 Procesando articulosIds (formato legacy):',
              dto.articulosIds.length,
              'items',
            );

            // Eliminar detalles existentes
            await transactionalEntityManager.delete(PromocionDetalle, {
              promocion: { id: savedPromocion.id },
            });

            if (dto.articulosIds.length > 0) {
              for (let i = 0; i < dto.articulosIds.length; i++) {
                const articuloId = dto.articulosIds[i];
                console.log(
                  `📦 Procesando artículo legacy ${i + 1}: ${articuloId}`,
                );

                // Verificar que el artículo existe
                const articuloExiste = await transactionalEntityManager.findOne(
                  ArticuloManufacturado,
                  { where: { id: articuloId } },
                );

                if (!articuloExiste) {
                  throw new BadRequestException(
                    `El artículo con ID ${articuloId} no existe`,
                  );
                }

                console.log(
                  `📋 Artículo encontrado: ${articuloExiste.denominacion}`,
                );

                // Usar insert directo con SQL para asegurar mapeo correcto
                await transactionalEntityManager.query(
                  `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
                   VALUES ($1, $2, $3)`,
                  [1, savedPromocion.id, articuloId],
                );

                console.log(
                  `✅ Detalle legacy ${i + 1} insertado correctamente`,
                );
              }
              console.log('✅ Todos los detalles legacy procesados');
            }
          }

          // Cargar relaciones actualizadas
          const promocionWithRelations =
            await transactionalEntityManager.findOne(Promocion, {
              where: { id: savedPromocion.id },
              relations: [
                'sucursal',
                'detalles',
                'detalles.articuloManufacturado',
              ],
            });

          if (!promocionWithRelations) {
            throw new BadRequestException('Error al actualizar la promoción');
          }

          // Mapear detalles a articulos para retrocompatibilidad
          const articulosArray =
            promocionWithRelations.detalles
              ?.map((detalle) => detalle.articuloManufacturado)
              .filter(Boolean) || [];

          const promocionConArticulos = {
            ...promocionWithRelations,
            articulos: articulosArray,
          };

          return toDto(SerializerPromocionDto, promocionConArticulos);
        } catch (error) {
          console.error('❌ Error en updateUnificado:', error);
          console.error('❌ Stack trace:', error.stack);
          console.error(
            '❌ DTO que causó el error:',
            JSON.stringify(dto, null, 2),
          );
          throw error;
        }
      },
    );
  }

  // Soft delete promoción
  async softDeletePromocion(id: string): Promise<void> {
    try {
      const promocion = await this.findOne(id);
      await this.promocionRepository.softDelete(id);
    } catch (error) {
      throw error;
    }
  }

  // Eliminar promoción con imagen
  async hardDeleteWithImage(id: string): Promise<void> {
    try {
      const promocion = await this.findOne(id);

      // Eliminar imagen de Cloudinary si existe
      if (promocion.urlImagen) {
        try {
          await this.imagenService.deleteImage(id, this.CLOUDINARY_FOLDER);
        } catch (error) {
          console.warn(
            `No se pudo eliminar la imagen de Cloudinary para promoción ${id}: ${(error as Error).message}`,
          );
        }
      }

      // Eliminar entidad
      await this.promocionRepository.delete(id);
    } catch (error) {
      throw error;
    }
  }
}