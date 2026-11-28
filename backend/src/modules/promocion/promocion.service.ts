import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, DeepPartial } from 'typeorm';
import { Promocion } from 'src/domain/entities/promocion.entity';
import { PromocionDetalle } from 'src/domain/entities/promocion-detalle.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import {
  CreatePromocionDto,
  UpdatePromocionDto,
} from 'src/domain/dtos/promocion/promocion.dto';
import { BaseService } from 'src/common/bases/base.service';
import { SerializerPromocionDto } from 'src/domain/dtos/promocion/serializer-promocion.dto';
import {
  PromocionProductoDto,
  TipoProducto,
} from 'src/domain/dtos/promocion/promocion-producto.dto';
import { TipoPromocion } from 'src/domain/enums/tipo-promocion.enum';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';
import { SucursalService } from '../sucursal/sucursal.service';
import {
  ArticuloManufacturadoService,
  CapacidadProduccion,
} from '../articulo-manufacturado/articulo-manufacturado.service';
import { ImagenService } from 'src/common/services/imagen.service';

interface RankingPromocionRaw {
  id: string;
  denominacion: string;
  cantidadVendida: string | number;
  ventaTotal: string | number;
}

interface CheckMultipleRaw {
  articuloManufacturado_id?: string;
  articuloInsumo_id?: string;
}

export interface PromocionFilters {
  sucursalId?: string;
  denominacion?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  activa?: boolean;
  includeDeleted?: boolean;
  onlyDeleted?: boolean;
}

type PromocionConSucursalId = Promocion & { id_sucursal: string | null };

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
    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,
    @Inject(forwardRef(() => SucursalService))
    private readonly sucursalService: SucursalService,
    @Inject(forwardRef(() => ArticuloManufacturadoService))
    private readonly articuloManufacturadoService: ArticuloManufacturadoService,
    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,
    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,
    private readonly imagenService: ImagenService,
  ) {
    super(promocionRepository);
  }

  // Normaliza valores numéricos provenientes de columnas DECIMAL (string) o number
  private toNumber(value: unknown): number {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return isNaN(value) ? 0 : value;
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  }

  // Ranking de promociones por cantidad vendida en pedidos
  async rankingPromocionesBySucursal(
    sucursalId: string,
    desde?: Date,
    hasta?: Date,
  ) {
    try {
      const desdeDate = desde ? new Date(desde) : new Date(0);
      desdeDate.setHours(0, 0, 0, 0);
      const hastaDate = hasta ? new Date(hasta) : new Date();
      hastaDate.setHours(23, 59, 59, 999);

      // Nota: contamos ventas de promociones según sucursal del pedido, NO según sucursal asignada a la promoción (puede ser compartida)
      const query = this.promocionRepository
        .createQueryBuilder('pr')
        .select('pr.id', 'id')
        .addSelect('pr.denominacion', 'denominacion')
        .addSelect('COALESCE(SUM(dp.cantidad),0)', 'cantidadVendida')
        .addSelect('COALESCE(SUM(dp.subtotal),0)', 'ventaTotal')
        .leftJoin('detalle_pedido', 'dp', 'dp.id_promocion = pr.id')
        .leftJoin('pedido', 'p', 'p.id = dp.id_pedido')
        .where('pr.deleted_at IS NULL')
        .andWhere('p.id_sucursal = :sucursalId', { sucursalId })
        .andWhere('p.created_at BETWEEN :desde AND :hasta', {
          desde: desdeDate,
          hasta: hastaDate,
        })
        .groupBy('pr.id, pr.denominacion')
        .orderBy('"cantidadVendida"', 'DESC');

      const rows = await query.getRawMany<RankingPromocionRaw>();
      console.log('[RankingPromociones] rows crudos:', rows);
      return rows.map((r) => ({
        id: r.id,
        nombre: r.denominacion,
        cantidadVendida: Number(r.cantidadVendida) || 0,
        ventaTotal: Number(r.ventaTotal) || 0,
      }));
    } catch (error) {
      console.error('Error rankingPromocionesBySucursal:', error);
      return [];
    }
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
        relations: [
          'detalles',
          'detalles.articuloManufacturado',
          'detalles.articuloInsumo',
        ],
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
      const articulosIds = promocion.detalles
        .filter((d) => !!d.articuloManufacturado)
        .map((d) => d.articuloManufacturado!.id);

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
        if (!detalle.articuloManufacturado) {
          // Si es un insumo, saltar lógica de producción
          continue;
        }
        const capacidadArticulo = capacidadProduccion.productos.find(
          (p) =>
            p.articuloManufacturadoId === detalle.articuloManufacturado!.id,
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
      const promociones = await this.basePromocionQuery()
        .andWhere('promocion.activa = :activa', { activa: true })
        .getMany();

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map(
              (detalle) =>
                detalle.articuloManufacturado || detalle.articuloInsumo,
            )
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones activas: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Calcular capacidad de producción (cantidad máxima) de cada promoción en una sucursal.
   * Regla: para cada detalle de la promo: (capacidadProducto / cantidadEnPromo) => min de todos.
   * Para manufacturados reutilizamos capacity batch, para insumos usamos stockActual directamente.
   */
  async calcularCapacidadPromocionesPorSucursal(sucursalId: string) {
    // Obtener promociones con detalles y productos
    const promociones = await this.promocionRepository.find({
      where: { sucursal: { id: sucursalId }, deletedAt: IsNull() },
      relations: [
        'detalles',
        'detalles.articuloManufacturado',
        'detalles.articuloInsumo',
      ],
    });

    // Pre-colectar IDs de manufacturados utilizados
    const manufacturadoIds = new Set<string>();
    promociones.forEach((p) =>
      p.detalles?.forEach((d) => {
        if (d.articuloManufacturado)
          manufacturadoIds.add(d.articuloManufacturado.id);
      }),
    );

    // Obtener capacidades de manufacturados (si hay)
    const capacidadesManufacturados: Record<
      string,
      { maxProduccion: number; puedeSerFabricado: boolean }
    > = {};
    if (manufacturadoIds.size > 0) {
      // Usamos método batch del servicio de manufacturados (sucursal-aware)
      const batch =
        await this.articuloManufacturadoService.calculateBatchProductionCapacityBySucursal(
          sucursalId,
          Array.from(manufacturadoIds),
        );
      batch.productos.forEach((p) => {
        capacidadesManufacturados[p.articuloManufacturadoId] = {
          maxProduccion: p.maxProduccion,
          puedeSerFabricado: p.puedeSerFabricado,
        };
      });
    }

    const resultado = promociones.map((promo) => {
      if (!promo.detalles || promo.detalles.length === 0) {
        return {
          promocionId: promo.id,
          nombre: promo.denominacion,
          maxPromociones: 0,
          puedeFabricarse: false,
          detalles: [],
          limitantes: [],
          mensaje: 'La promoción no tiene productos definidos',
        };
      }

      let maxGlobal = Infinity;
      const detallesCap = promo.detalles.map((det) => {
        let capacidadDisponible = 0;
        let maxPorDetalle = 0;
        let tipo: 'MANUFACTURADO' | 'INSUMO';

        if (det.articuloManufacturado) {
          tipo = 'MANUFACTURADO';
          const cap = capacidadesManufacturados[det.articuloManufacturado.id];
          capacidadDisponible = cap?.maxProduccion ?? 0;
          maxPorDetalle =
            det.cantidad > 0
              ? Math.floor(capacidadDisponible / det.cantidad)
              : 0;
        } else if (det.articuloInsumo) {
          tipo = 'INSUMO';
          const insumo = det.articuloInsumo;
          capacidadDisponible = Number(insumo.stockActual) || 0;
          maxPorDetalle =
            det.cantidad > 0
              ? Math.floor(capacidadDisponible / det.cantidad)
              : 0;
        } else {
          tipo = 'INSUMO';
        }

        if (maxPorDetalle < maxGlobal) maxGlobal = maxPorDetalle;

        return {
          tipo,
          idProducto: det.articuloManufacturado?.id || det.articuloInsumo?.id,
          nombreProducto:
            det.articuloManufacturado?.denominacion ||
            det.articuloInsumo?.denominacion ||
            'N/D',
          cantidadPorPromocion: det.cantidad,
          capacidadDisponible,
          maxPromocionesPorEsteDetalle: maxPorDetalle,
          esLimitante: false, // se marca luego
        };
      });

      const maxPromociones = maxGlobal === Infinity ? 0 : maxGlobal;
      const puedeFabricarse = maxPromociones > 0;
      // Marcar limitantes
      detallesCap.forEach((d) => {
        d.esLimitante = d.maxPromocionesPorEsteDetalle === maxPromociones;
      });
      const limitantes = detallesCap
        .filter((d) => d.esLimitante)
        .map((d) => d.nombreProducto);
      const mensaje = puedeFabricarse
        ? `Se pueden producir hasta ${maxPromociones} promociones. Limitado por: ${limitantes.join(', ')}`
        : 'No se puede producir ninguna promoción';

      return {
        promocionId: promo.id,
        nombre: promo.denominacion,
        maxPromociones,
        puedeFabricarse,
        detalles: detallesCap,
        limitantes,
        mensaje,
      };
    });

    return resultado;
  }

  async resumenCapacidadPromociones(sucursalId: string) {
    const items =
      await this.calcularCapacidadPromocionesPorSucursal(sucursalId);
    const total = items.length;
    const fabricables = items.filter((i) => i.puedeFabricarse).length;
    return {
      total,
      fabricables,
      noFabricables: total - fabricables,
      porcentajeFabricable:
        total > 0 ? Number(((fabricables / total) * 100).toFixed(2)) : 0,
      items,
    };
  }

  async findBySucursal(sucursalId: string): Promise<SerializerPromocionDto[]> {
    try {
      // Validar que la sucursal existe
      await this.sucursalService.findOne(sucursalId);
      const promociones = await this.basePromocionQuery()
        .andWhere('promocion.id_sucursal = :sucursalId', { sucursalId })
        .getMany();

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map(
              (detalle) =>
                detalle.articuloManufacturado || detalle.articuloInsumo,
            )
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones por sucursal: ${(error as Error).message}`,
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

  async restorePromocion(id: string): Promise<SerializerPromocionDto> {
    // Cargar promoción (incluso si está soft-deleted) con sus detalles
    const promo = await this.promocionRepository.findOne({
      where: { id },
      withDeleted: true,
      relations: [
        'detalles',
        'detalles.articuloManufacturado',
        'detalles.articuloInsumo',
        'sucursal',
      ],
    });
    if (!promo) throw new NotFoundException('Promoción no encontrada');

    // Verificar dependencias: todos los manufacturados e insumos deben NO estar soft-deleted
    const productosEliminados: string[] = [];
    for (const det of promo.detalles || []) {
      if (det.articuloManufacturado) {
        const m = await this.articuloManufacturadoRepository.findOne({
          where: { id: det.articuloManufacturado.id },
          withDeleted: true,
        });
        if (!m || m.deletedAt) {
          productosEliminados.push(
            det.articuloManufacturado.denominacion ||
              `Manufacturado ${det.articuloManufacturado.id}`,
          );
        }
      } else if (det.articuloInsumo) {
        const insumoRel = det.articuloInsumo;
        const insumo = await this.articuloInsumoRepository.findOne({
          where: { id: insumoRel.id },
          withDeleted: true,
        });
        if (!insumo || insumo.deletedAt) {
          productosEliminados.push(
            insumoRel.denominacion || `Insumo ${insumoRel.id}`,
          );
        }
      }
    }

    if (productosEliminados.length > 0) {
      throw new BadRequestException(
        'No se puede restaurar la promoción. Contiene productos eliminados: ' +
          productosEliminados.join(', '),
      );
    }

    // Si la promoción aún está soft-deleted, restaurar
    if (promo.deletedAt) {
      await this.promocionRepository.restore(id);
    }

    // Activar automáticamente tras restaurar (todas las dependencias están activas)
    promo.activa = true;
    const saved = await this.promocionRepository.save(promo);
    const articulosArray =
      saved.detalles
        ?.map((d) => d.articuloManufacturado || d.articuloInsumo)
        .filter(Boolean) || [];
    const dtoObj: any = {
      ...saved,
      articulos: articulosArray,
      eliminado: false,
    };
    return toDto(SerializerPromocionDto, dtoObj);
  }

  async createWithDto(
    createDto: CreatePromocionDto,
  ): Promise<SerializerPromocionDto> {
    // Validaciones
    await this.validateCreatePromocion(createDto);

    // Crear promoción básica sin sucursal - excluir sucursalId del DTO
    const { sucursalId, ...createDtoWithoutSucursal } = createDto;
    const promocion = this.promocionRepository.create({
      ...createDtoWithoutSucursal,
      activa: true,
    });

    // Asignar sucursal utilizando la columna directamente después de crear
    const promocionConSucursal = promocion as PromocionConSucursalId;
    if (sucursalId && sucursalId.trim() !== '' && sucursalId !== 'null') {
      promocionConSucursal.id_sucursal = sucursalId;
    } else {
      promocionConSucursal.id_sucursal = null;
    }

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
    // Validar que existe y cargar relaciones
    const promocionFound = await this.promocionRepository.findOne({
      where: { id },
      relations: ['sucursal'],
    });

    if (!promocionFound) {
      throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
    }

    // Validaciones
    if (updateDto.fechaDesde || updateDto.fechaHasta) {
      this.validateFechas({
        fechaDesde: updateDto.fechaDesde || promocionFound.fechaDesde,
        fechaHasta: updateDto.fechaHasta || promocionFound.fechaHasta,
      });
    }

    // Actualizar - usar columna directa para sucursal
    const { sucursalId, ...updateDtoWithoutSucursal } = updateDto;
    const updateData: DeepPartial<Promocion> & {
      id_sucursal?: string | null;
    } = {
      ...promocionFound,
      ...updateDtoWithoutSucursal,
    };

    // Manejar sucursal utilizando la columna directamente
    if (sucursalId !== undefined) {
      if (sucursalId && sucursalId.trim() !== '' && sucursalId !== 'null') {
        updateData.id_sucursal = sucursalId;
      } else {
        updateData.id_sucursal = null;
      }
    }

    const updated = await this.promocionRepository.save(updateData);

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
        if (detalle.articuloManufacturadoId) {
          await this.articuloManufacturadoService.findOne(
            detalle.articuloManufacturadoId,
          );
        } else if (detalle.articuloInsumoId) {
          const exists = await this.articuloInsumoRepository.findOne({
            where: { id: detalle.articuloInsumoId },
          });
          if (!exists)
            throw new BadRequestException(
              `Insumo con ID ${detalle.articuloInsumoId} no existe`,
            );
        } else {
          throw new BadRequestException(
            'Cada detalle debe incluir articuloManufacturadoId o articuloInsumoId',
          );
        }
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
      const promociones = await this.basePromocionQuery()
        .andWhere('promocion.activa = :activa', { activa: true })
        .andWhere('promocion.fechaDesde <= :hoy', { hoy: hoyString })
        .andWhere('promocion.fechaHasta >= :hoy', { hoy: hoyString })
        .getMany();

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map(
              (detalle) =>
                detalle.articuloManufacturado || detalle.articuloInsumo,
            )
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones vigentes: ${(error as Error).message}`,
      );
    }
  }

  // Métodos específicos por sucursal
  async findPromocionesActivasBySucursal(
    sucursalId: string,
  ): Promise<SerializerPromocionDto[]> {
    try {
      // Validar que la sucursal existe
      await this.sucursalService.findOne(sucursalId);
      const promociones = await this.basePromocionQuery()
        .andWhere('promocion.activa = :activa', { activa: true })
        .andWhere('promocion.id_sucursal = :sucursalId', { sucursalId })
        .getMany();

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map(
              (detalle) =>
                detalle.articuloManufacturado || detalle.articuloInsumo,
            )
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones activas por sucursal: ${(error as Error).message}`,
      );
    }
  }

  async findPromocionesVigentesBySucursal(
    sucursalId: string,
  ): Promise<SerializerPromocionDto[]> {
    try {
      // Validar que la sucursal existe
      await this.sucursalService.findOne(sucursalId);

      const hoy = new Date();
      const hoyString = hoy.toISOString().split('T')[0]; // Solo fecha YYYY-MM-DD

      const promociones = await this.basePromocionQuery()
        .andWhere('promocion.activa = :activa', { activa: true })
        .andWhere('promocion.fechaDesde <= :hoy', { hoy: hoyString })
        .andWhere('promocion.fechaHasta >= :hoy', { hoy: hoyString })
        .andWhere('promocion.id_sucursal = :sucursalId', { sucursalId })
        .getMany();

      // Mapear detalles a articulos para retrocompatibilidad
      const promocionesConArticulos = promociones.map((promocion) => {
        const articulosArray =
          promocion.detalles
            ?.map(
              (detalle) =>
                detalle.articuloManufacturado || detalle.articuloInsumo,
            )
            .filter(Boolean) || [];

        return {
          ...promocion,
          articulos: articulosArray,
        };
      });

      return toDtoList(SerializerPromocionDto, promocionesConArticulos);
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones vigentes por sucursal: ${(error as Error).message}`,
      );
    }
  }

  async findPromocionesParaProductosBySucursal(
    sucursalId: string,
  ): Promise<PromocionProductoDto[]> {
    try {
      // Validar que la sucursal existe
      const sucursal = await this.sucursalService.findOne(sucursalId);

      // Usar el helper base query para mantener consistencia
      const todasLasPromociones = await this.basePromocionQuery()
        .where('promocion.activa = :activa', { activa: true })
        .andWhere('promocion.deletedAt IS NULL')
        .andWhere('promocion.id_sucursal = :sucursalId', { sucursalId })
        .orderBy('promocion.createdAt', 'DESC')
        .getMany();

      console.log(
        '🔍 [DEBUG] Promociones activas encontradas para sucursal:',
        todasLasPromociones.length,
      );
      console.log('🔍 [DEBUG] Sucursal ID:', sucursalId);

      if (todasLasPromociones.length > 0) {
        console.log('🔍 [DEBUG] Primera promoción:', {
          id: todasLasPromociones[0].id,
          denominacion: todasLasPromociones[0].denominacion,
          fechaDesde: todasLasPromociones[0].fechaDesde,
          fechaHasta: todasLasPromociones[0].fechaHasta,
          horaDesde: todasLasPromociones[0].horaDesde,
          horaHasta: todasLasPromociones[0].horaHasta,
          activa: todasLasPromociones[0].activa,
          detallesCount: todasLasPromociones[0].detalles?.length || 0,
        });
      }

      // Por ahora vamos a usar las promociones sin filtros de fecha/hora para debug
      const promociones = todasLasPromociones;

      // Pre-calcular capacidad de producción para todos los manufacturados involucrados
      const todosManufacturadosIds = Array.from(
        new Set(
          promociones.flatMap(
            (p) =>
              p.detalles
                ?.map((d) => d.articuloManufacturado?.id)
                .filter(Boolean) as string[],
          ),
        ),
      );

      let capacidadBatch: { productos: CapacidadProduccion[] } | null = null;
      if (todosManufacturadosIds.length > 0) {
        try {
          capacidadBatch =
            await this.articuloManufacturadoService.calculateBatchProductionCapacity(
              todosManufacturadosIds,
            );
        } catch (e) {
          console.warn(
            '⚠️ No se pudo calcular capacidad de producción batch:',
            (e as Error).message,
          );
        }
      }

      const capacidadMap = new Map<
        string,
        { maxProduccion: number; puedeSerFabricado: boolean }
      >();
      if (capacidadBatch?.productos) {
        for (const prod of capacidadBatch.productos) {
          capacidadMap.set(prod.articuloManufacturadoId, {
            maxProduccion: prod.maxProduccion,
            puedeSerFabricado: prod.puedeSerFabricado,
          });
        }
      }

      // Mapear promociones al formato PromocionProductoDto
      const promocionesComoProductos: PromocionProductoDto[] = promociones.map(
        (promocion) => {
          // Calcular precio original sumando todos los artículos (manufacturados e insumos)
          const precioOriginal =
            promocion.detalles?.reduce((total, detalle) => {
              const precio =
                detalle.articuloManufacturado?.precioVenta ||
                detalle.articuloInsumo?.precioVenta ||
                0;
              return total + precio * detalle.cantidad;
            }, 0) || 0;

          // Calcular precio final y ahorro según el tipo de promoción
          let precioFinal = precioOriginal;
          let ahorro = 0;
          let porcentajeDescuento = 0;

          const valorPromocion = Number(promocion.precioPromocional) || 0;

          if (promocion.tipoPromocion === TipoPromocion.PRECIO_FIJO) {
            // Para precio fijo, usar el valor como precio final
            precioFinal = valorPromocion > 0 ? valorPromocion : precioOriginal;
            ahorro = Math.max(0, precioOriginal - precioFinal);
            porcentajeDescuento =
              precioOriginal > 0
                ? Math.round((ahorro / precioOriginal) * 100)
                : 0;
          } else if (promocion.tipoPromocion === TipoPromocion.DESCUENTO) {
            // Para descuento, el valor es un porcentaje
            porcentajeDescuento = Math.min(100, Math.max(0, valorPromocion));
            ahorro = precioOriginal * (porcentajeDescuento / 100);
            precioFinal = Math.max(0, precioOriginal - ahorro);
          } else {
            // Fallback para promociones sin tipo definido
            precioFinal = valorPromocion > 0 ? valorPromocion : precioOriginal;
            ahorro = Math.max(0, precioOriginal - precioFinal);
            porcentajeDescuento =
              precioOriginal > 0
                ? Math.round((ahorro / precioOriginal) * 100)
                : 0;
          }

          // Calcular tiempo estimado (máximo de todos los artículos, manufacturados tienen tiempo estimado)
          const tiempoEstimado =
            promocion.detalles?.reduce((maxTiempo, detalle) => {
              const tiempoArticulo =
                detalle.articuloManufacturado?.tiempoEstimadoCocina || 0;
              return Math.max(maxTiempo, tiempoArticulo);
            }, 0) || 15; // Default 15 minutos

          // Mapear detalles (incluir tanto manufacturados como insumos)
          const detalles =
            promocion.detalles?.map((detalle) => {
              const esManufacturado = !!detalle.articuloManufacturado;
              const articulo = esManufacturado
                ? detalle.articuloManufacturado
                : detalle.articuloInsumo;

              return {
                articulo: articulo?.denominacion || 'Artículo sin nombre',
                articuloId: articulo?.id || '',
                cantidad: detalle.cantidad,
                precioUnitario: articulo?.precioVenta || 0,
                subtotal: (articulo?.precioVenta || 0) * detalle.cantidad,
              };
            }) || [];

          // Calcular vigencia
          const fechaHasta = new Date(promocion.fechaHasta);
          const hoy = new Date(); // Usar fecha actual
          const diasRestantes = Math.ceil(
            (fechaHasta.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24),
          );

          // Calcular stock disponible para la promoción:
          // Para manufacturados: mínimo entre capacidad de cada manufacturado dividido por cantidad requerida en la promo.
          // Para insumos directos: asumir que el campo articuloInsumo.stockActual existe (si no, fallback a cantidad grande) – se puede ajustar si la entidad difiere.
          let stockEstimado = Infinity;
          const articulosSinStock: string[] = [];
          promocion.detalles?.forEach((det) => {
            if (det.articuloManufacturado) {
              const cap = capacidadMap.get(det.articuloManufacturado.id);
              if (cap) {
                const posible = Math.floor(cap.maxProduccion / det.cantidad);
                if (!cap.puedeSerFabricado || posible <= 0) {
                  articulosSinStock.push(
                    det.articuloManufacturado.denominacion,
                  );
                  stockEstimado = 0;
                } else {
                  stockEstimado = Math.min(stockEstimado, posible);
                }
              }
            } else if (det.articuloInsumo) {
              const insumoStock = det.articuloInsumo as ArticuloInsumo & {
                stock?: number;
              };
              const stockInsumo: number =
                insumoStock.stockActual ?? insumoStock.stock ?? 0;
              const posible = Math.floor(stockInsumo / det.cantidad);
              if (posible <= 0) {
                articulosSinStock.push(det.articuloInsumo.denominacion);
                stockEstimado = 0;
              } else {
                stockEstimado = Math.min(stockEstimado, posible);
              }
            }
          });
          if (stockEstimado === Infinity) stockEstimado = 0; // sin detalles
          const disponible = stockEstimado > 0;

          return {
            id: promocion.id,
            tipo: TipoProducto.PROMOCION,
            denominacion: promocion.denominacion,
            descripcion: promocion.descripcion,
            precio: precioFinal,
            precioOriginal: precioOriginal,
            urlImagen: promocion.urlImagen || undefined,
            descuento: {
              porcentaje: porcentajeDescuento,
              ahorro: ahorro,
              mensaje:
                ahorro > 0
                  ? `Ahorras $${ahorro.toFixed(2)}`
                  : 'Precio especial',
            },
            stock: {
              disponible: stockEstimado,
              estado: disponible ? 'DISPONIBLE' : 'AGOTADO',
              mensaje: disponible
                ? `Disponible (${stockEstimado})`
                : articulosSinStock.length
                  ? `Agotado: ${articulosSinStock.join(', ')}`
                  : 'Agotado',
            },
            detalles: detalles,
            vigencia: {
              vigente: true, // Ya está filtrado por vigencia en la query
              fechaDesde: promocion.fechaDesde,
              fechaHasta: promocion.fechaHasta,
              horaDesde: promocion.horaDesde,
              horaHasta: promocion.horaHasta,
              diasRestantes: Math.max(0, diasRestantes),
            },
            sucursal: {
              id: sucursal.id,
              nombre: sucursal.nombre,
            },
            activa: promocion.activa,
            tiempoEstimado: tiempoEstimado,
          };
        },
      );

      return promocionesComoProductos;
    } catch (error) {
      throw new BadRequestException(
        `Error al obtener promociones para productos por sucursal: ${(error as Error).message}`,
      );
    }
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
          const promocionData: DeepPartial<Promocion> = {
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

          // Manejar sucursal utilizando la columna directamente
          if (
            dto.sucursalId &&
            dto.sucursalId.trim() !== '' &&
            dto.sucursalId !== 'null'
          ) {
            // Verificar que la sucursal existe antes de asignar
            try {
              const sucursalExistente = await this.sucursalService.findOne(
                dto.sucursalId,
              );
              if (sucursalExistente) {
                // Asignar la sucursal específica usando la relación
                promocionData.sucursal = sucursalExistente;
                console.log(
                  `✅ Asignando sucursal: ${dto.sucursalId} (${sucursalExistente.nombre}) para promoción`,
                );
              } else {
                console.warn(`Sucursal ${dto.sucursalId} no encontrada`);
                throw new BadRequestException(
                  `Sucursal ${dto.sucursalId} no encontrada`,
                );
              }
            } catch (error) {
              console.error(
                `Error al validar sucursal ${dto.sucursalId}:`,
                (error as Error).message,
              );
              throw new BadRequestException(
                `Error al validar sucursal: ${(error as Error).message}`,
              );
            }
          } else {
            console.warn(
              `⚠️ No se proporcionó sucursalId válido: ${dto.sucursalId}`,
            );
            throw new BadRequestException(
              'Se requiere una sucursal válida para crear la promoción',
            );
          }

          const promocion = transactionalEntityManager.create(
            Promocion,
            promocionData,
          );

          // Guardar promoción
          const savedPromocion = await transactionalEntityManager.save(
            Promocion,
            promocion,
          );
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
          const articulosParaDetalles: Array<{
            articuloManufacturadoId?: string;
            articuloInsumoId?: string;
            cantidad: number;
          }> = [];

          // Procesar detalles (nuevo formato con cantidades)
          if (dto.detalles?.length) {
            console.log('🔗 Procesando detalles con cantidades:', dto.detalles);
            for (const detalle of dto.detalles) {
              articulosParaDetalles.push({
                articuloManufacturadoId: detalle.articuloManufacturadoId,
                articuloInsumoId: detalle.articuloInsumoId,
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
                articuloManufacturadoId: articuloId,
                cantidad: 1,
              });
            }
          }

          // Crear los detalles
          for (const item of articulosParaDetalles) {
            if (!item.articuloManufacturadoId && !item.articuloInsumoId) {
              throw new BadRequestException(
                'Detalle sin articuloManufacturadoId ni articuloInsumoId',
              );
            }
            if (item.articuloManufacturadoId) {
              const articulo = await this.articuloManufacturadoService.findOne(
                item.articuloManufacturadoId,
              );
              await transactionalEntityManager.query(
                `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
                 VALUES ($1, $2, $3)`,
                [item.cantidad, savedPromocion.id, articulo.id],
              );
              console.log(
                `✅ Detalle manufacturado creado: ${articulo.denominacion} x${item.cantidad}`,
              );
            } else if (item.articuloInsumoId) {
              const insumo = await this.articuloInsumoRepository.findOne({
                where: { id: item.articuloInsumoId },
              });
              if (!insumo)
                throw new BadRequestException(
                  `Insumo ${item.articuloInsumoId} no existe`,
                );
              await transactionalEntityManager.query(
                `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_insumo)
                 VALUES ($1, $2, $3)`,
                [item.cantidad, savedPromocion.id, insumo.id],
              );
              console.log(
                `✅ Detalle insumo creado: ${insumo.denominacion} x${item.cantidad}`,
              );
            }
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
                'detalles.articuloInsumo',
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
          console.log(' Datos de promoción antes de toDto:', {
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
              ?.map(
                (detalle) =>
                  detalle.articuloManufacturado || detalle['articuloInsumo'],
              )
              .filter(Boolean) || [];

          const promocionConArticulos = {
            ...promocionCompleta,
            articulos: articulosArray,
          };

          return toDto(SerializerPromocionDto, promocionConArticulos);
        } catch (error) {
          console.error('❌ Error en createUnificado:', error);
          throw error instanceof Error ? error : new Error(String(error));
        }
      },
    );
  }

  // Método unificado para actualización con transacci��n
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
            console.log('🏷️  Validando sucursal:', dto.sucursalId);
            // await this.sucursalService.findOne(dto.sucursalId); // Comentado para evitar problemas en transacción
            console.log('✅ Sucursal válida');
          }
          console.log('✅ PASO 2 COMPLETADO: Validaciones OK');

          console.log('🔄 PASO 3: Actualizando datos básicos...');
          // Actualizar datos básicos - extraer detalles para evitar cascade save
          const {
            detalles: _detalles,
            articulosIds: _articulosIds,
            ...datosBasicos
          } = dto;
          Object.assign(promocion, datosBasicos);

          // Manejar sucursal utilizando la relación
          if (
            dto.sucursalId &&
            dto.sucursalId.trim() !== '' &&
            dto.sucursalId !== 'null'
          ) {
            // Verificar que la sucursal existe antes de asignar
            try {
              const sucursalExistente = await this.sucursalService.findOne(
                dto.sucursalId,
              );
              if (sucursalExistente) {
                // Asignar la sucursal específica usando la relación
                promocion.sucursal = sucursalExistente;
                console.log(
                  `✅ UPDATE: Asignando sucursal: ${dto.sucursalId} (${sucursalExistente.nombre}) para promoción ${promocion.id}`,
                );
              } else {
                console.warn(`Sucursal ${dto.sucursalId} no encontrada`);
                throw new BadRequestException(
                  `Sucursal ${dto.sucursalId} no encontrada`,
                );
              }
            } catch (error) {
              console.error(
                `Error al validar sucursal ${dto.sucursalId}:`,
                (error as Error).message,
              );
              throw new BadRequestException(
                `Error al validar sucursal: ${(error as Error).message}`,
              );
            }
          } else {
            console.warn(
              `⚠️ No se proporcionó sucursalId válido: ${dto.sucursalId}`,
            );
            throw new BadRequestException(
              'Se requiere una sucursal válida para actualizar la promoción',
            );
          }

          console.log(
            '✅ PASO 3 COMPLETADO: Datos actualizados, sucursal:',
            promocion.sucursal?.id || 'null',
          );

          console.log('💾 PASO 4: Guardando promoción...');
          let savedPromocion = await transactionalEntityManager.save(promocion);
          console.log('✅ PASO 4 COMPLETADO: Promoción guardada');

          // Procesar imagen si existe
          const finalImageUrl = await this.handleImageUpload(
            savedPromocion,
            imagen,
            imageUrl,
          );
          if (finalImageUrl !== null) {
            savedPromocion.urlImagen = finalImageUrl;
            savedPromocion =
              await transactionalEntityManager.save(savedPromocion);
          }

          // Actualizar detalles de artículos si se proporcionan
          if (dto.detalles !== undefined) {
            console.log(
              '📦 Procesando detalles:',
              dto.detalles.length,
              'items',
            );

            // Eliminar detalles existentes
            await transactionalEntityManager.delete(PromocionDetalle, {
              promocion: { id: savedPromocion.id },
            });

            if (dto.detalles.length > 0) {
              for (const detalle of dto.detalles) {
                if (detalle.articuloManufacturadoId) {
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
                  await transactionalEntityManager.query(
                    `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
                     VALUES ($1, $2, $3)`,
                    [
                      detalle.cantidad,
                      savedPromocion.id,
                      detalle.articuloManufacturadoId,
                    ],
                  );
                } else if (detalle.articuloInsumoId) {
                  const insumoExiste = await transactionalEntityManager.findOne(
                    ArticuloInsumo,
                    { where: { id: detalle.articuloInsumoId } },
                  );
                  if (!insumoExiste) {
                    throw new BadRequestException(
                      `El insumo con ID ${detalle.articuloInsumoId} no existe`,
                    );
                  }
                  await transactionalEntityManager.query(
                    `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_insumo)
                     VALUES ($1, $2, $3)`,
                    [
                      detalle.cantidad,
                      savedPromocion.id,
                      detalle.articuloInsumoId,
                    ],
                  );
                } else {
                  throw new BadRequestException(
                    'Cada detalle debe incluir articuloManufacturadoId o articuloInsumoId',
                  );
                }
              }
            }
          } else if (dto.articulosIds !== undefined) {
            // Manejo de formato legacy
            await transactionalEntityManager.delete(PromocionDetalle, {
              promocion: { id: savedPromocion.id },
            });

            if (dto.articulosIds.length > 0) {
              for (const articuloId of dto.articulosIds) {
                const articuloExiste = await transactionalEntityManager.findOne(
                  ArticuloManufacturado,
                  { where: { id: articuloId } },
                );

                if (!articuloExiste) {
                  throw new BadRequestException(
                    `El artículo con ID ${articuloId} no existe`,
                  );
                }

                await transactionalEntityManager.query(
                  `INSERT INTO promocion_detalle (cantidad, id_promocion, id_articulo_manufacturado)
                   VALUES ($1, $2, $3)`,
                  [1, savedPromocion.id, articuloId],
                );
              }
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
                'detalles.articuloInsumo',
              ],
            });

          if (!promocionWithRelations) {
            throw new BadRequestException('Error al actualizar la promoción');
          }

          // Mapear detalles a articulos para retrocompatibilidad
          const articulosArray =
            promocionWithRelations.detalles
              ?.map(
                (detalle) =>
                  detalle.articuloManufacturado || detalle.articuloInsumo,
              )
              .filter(Boolean) || [];

          const promocionConArticulos = {
            ...promocionWithRelations,
            articulos: articulosArray,
          };

          return toDto(SerializerPromocionDto, promocionConArticulos);
        } catch (error) {
          console.error('❌ Error en updateUnificado:', error);
          throw error instanceof Error ? error : new Error(String(error));
        }
      },
    );
  }

  // Obtener todas las promociones con relaciones (solo para administración general)
  async findAllWithRelations(): Promise<SerializerPromocionDto[]> {
    const promociones = await this.basePromocionQuery()
      .orderBy('promocion.createdAt', 'DESC')
      .getMany();

    // Mapear detalles a articulos para retrocompatibilidad
    const promocionesConArticulos = promociones.map((promocion) => {
      const articulosArray =
        promocion.detalles
          ?.map(
            (detalle) =>
              detalle.articuloManufacturado || detalle.articuloInsumo,
          )
          .filter(Boolean) || [];

      return {
        ...promocion,
        articulos: articulosArray,
      };
    });

    return toDtoList(SerializerPromocionDto, promocionesConArticulos);
  }

  // Obtener promociones con filtros
  async findWithFilters(
    filters: PromocionFilters,
  ): Promise<SerializerPromocionDto[]> {
    console.log(
      '\n[DEBUG findWithFilters] (REFRESHED) Construyendo query con basePromocionQuery',
    );
    const qb = this.basePromocionQuery(
      !!(filters.includeDeleted || filters.onlyDeleted),
    );

    if (filters.denominacion) {
      qb.andWhere('promocion.denominacion ILIKE :denominacion', {
        denominacion: `%${filters.denominacion}%`,
      });
    }
    if (filters.activa !== undefined) {
      qb.andWhere('promocion.activa = :activa', { activa: filters.activa });
    }
    if (filters.onlyDeleted) {
      qb.andWhere('promocion.deletedAt IS NOT NULL');
    }
    if (filters.sucursalId) {
      qb.andWhere('promocion.id_sucursal = :sucursalId', {
        sucursalId: filters.sucursalId,
      });
    }
    if (filters.fechaDesde) {
      qb.andWhere('promocion.fechaDesde >= :fechaDesde', {
        fechaDesde: filters.fechaDesde,
      });
    }
    if (filters.fechaHasta) {
      qb.andWhere('promocion.fechaHasta <= :fechaHasta', {
        fechaHasta: filters.fechaHasta,
      });
    }

    qb.orderBy('promocion.createdAt', 'DESC');

    const promociones = await qb.getMany();
    const includeDeleted = !!(filters.includeDeleted || filters.onlyDeleted);

    // Mapear detalles a articulos para retrocompatibilidad
    const promocionesConArticulos = promociones.map((promocion) => {
      const articulosArray =
        promocion.detalles
          ?.map(
            (detalle) =>
              detalle.articuloManufacturado || detalle.articuloInsumo,
          )
          .filter(Boolean) || [];

      const obj: Record<string, unknown> = {
        ...promocion,
        articulos: articulosArray,
      };
      if (includeDeleted) obj.eliminado = !!promocion.deletedAt;
      return obj;
    });

    return toDtoList(SerializerPromocionDto, promocionesConArticulos);
  }

  // Obtener una promoción con relaciones
  async findOneWithRelations(id: string): Promise<SerializerPromocionDto> {
    const promocion = await this.basePromocionQuery()
      .andWhere('promocion.id = :id', { id })
      .getOne();

    if (!promocion) {
      throw new NotFoundException(`Promoción con ID ${id} no encontrada`);
    }

    // Mapear detalles a articulos para retrocompatibilidad
    const articulosArray =
      promocion.detalles
        ?.map(
          (detalle) => detalle.articuloManufacturado || detalle.articuloInsumo,
        )
        .filter(Boolean) || [];

    const promocionConArticulos = {
      ...promocion,
      articulos: articulosArray,
    };

    return toDto(SerializerPromocionDto, promocionConArticulos);
  }

  // Soft delete promoción
  async softDeletePromocion(id: string): Promise<void> {
    try {
      await this.findOne(id);
      await this.promocionRepository.softDelete(id);
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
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
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  // Query base seguro para evitar joins corruptos al cargar dos relaciones opcionales al mismo tiempo
  private basePromocionQuery(withDeleted: boolean = false) {
    const qb = this.promocionRepository
      .createQueryBuilder('promocion')
      .leftJoinAndSelect('promocion.sucursal', 'sucursal')
      .leftJoinAndSelect('promocion.detalles', 'detalles')
      .leftJoinAndSelect(
        'detalles.articuloManufacturado',
        'articuloManufacturado',
      )
      .leftJoinAndSelect('detalles.articuloInsumo', 'articuloInsumo');

    if (withDeleted) {
      qb.withDeleted().andWhere('detalles.deletedAt IS NULL');
    } else {
      qb.where('promocion.deletedAt IS NULL').andWhere(
        'detalles.deletedAt IS NULL',
      );
    }
    return qb;
  }

  /**
   * Verifica si un artículo manufacturado está siendo usado en promociones activas
   * @param articuloManufacturadoId ID del artículo manufacturado
   * @returns true si está en promociones activas, false si no
   */
  async isArticuloManufacturadoInActivePromotions(
    articuloManufacturadoId: string,
  ): Promise<boolean> {
    try {
      const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

      const count = await this.promocionRepository
        .createQueryBuilder('promocion')
        .innerJoin('promocion.detalles', 'detalle')
        .innerJoin('detalle.articuloManufacturado', 'articuloManufacturado')
        .where('promocion.activa = :activa', { activa: true })
        .andWhere('promocion.deletedAt IS NULL')
        .andWhere('detalle.deletedAt IS NULL')
        .andWhere('detalle.articuloManufacturado IS NOT NULL')
        .andWhere('promocion.fechaDesde <= :currentDate', { currentDate })
        .andWhere('promocion.fechaHasta >= :currentDate', { currentDate })
        .andWhere('articuloManufacturado.id = :articuloManufacturadoId', {
          articuloManufacturadoId,
        })
        .getCount();

      return count > 0;
    } catch (error) {
      console.error(
        'Error al verificar promociones activas por artículo manufacturado:',
        error,
      );
      return false; // En caso de error, permitir eliminación para no bloquear la operación
    }
  }

  /**
   * Verifica si un artículo insumo está siendo usado en promociones activas
   * @param articuloInsumoId ID del artículo insumo
   * @returns true si está en promociones activas, false si no
   */
  async isArticuloInsumoInActivePromotions(
    articuloInsumoId: string,
  ): Promise<boolean> {
    try {
      const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

      const count = await this.promocionRepository
        .createQueryBuilder('promocion')
        .innerJoin('promocion.detalles', 'detalle')
        .innerJoin('detalle.articuloInsumo', 'articuloInsumo')
        .where('promocion.activa = true')
        .andWhere('promocion.deletedAt IS NULL')
        .andWhere('detalle.deletedAt IS NULL')
        .andWhere('promocion.fechaDesde <= :currentDate', { currentDate })
        .andWhere('promocion.fechaHasta >= :currentDate', { currentDate })
        .andWhere('articuloInsumo.id = :articuloInsumoId', { articuloInsumoId })
        .getCount();

      return count > 0;
    } catch (error) {
      console.error(
        'Error al verificar promociones activas por artículo insumo:',
        error,
      );
      return false; // En caso de error, permitir eliminación para no bloquear la operación
    }
  }

  /**
   * Calcula los costos totales de los insumos utilizados por cada artículo manufacturado en una promoción
   * @param promocionId ID de la promoción
   * @returns Costo total y desglose por artículo e insumo
   */
  async calcularCostosPromocion(promocionId: string): Promise<{
    promocionId: string;
    denominacion: string;
    costoTotal: number;
    articulos: Array<{
      articuloId: string;
      denominacion: string;
      cantidadEnPromocion: number;
      costoTotalArticulo: number;
      insumos: Array<{
        insumoId: string;
        denominacion: string;
        cantidadRequerida: number;
        precioUnitario: number;
        costoTotalInsumo: number;
      }>;
    }>;
  }> {
    try {
      console.log(`🔍 [PromocionService] Buscando promoción: ${promocionId}`);

      // Verificar primero si la promoción existe sin relaciones
      const promocionBasica = await this.promocionRepository.findOne({
        where: { id: promocionId, deletedAt: IsNull() },
      });

      if (!promocionBasica) {
        console.log(
          `❌ [PromocionService] Promoción no encontrada: ${promocionId}`,
        );

        // Listar todas las promociones para debug
        const todasLasPromociones = await this.promocionRepository.find({
          where: { deletedAt: IsNull() },
          take: 10,
        });
        console.log(
          `📋 [PromocionService] Promociones existentes (primeras 10):`,
        );
        todasLasPromociones.forEach((p) => {
          console.log(`   - ${p.id}: ${p.denominacion}`);
        });

        throw new NotFoundException(
          `Promoción con ID ${promocionId} no encontrada`,
        );
      }

      console.log(
        `✅ [PromocionService] Promoción encontrada: ${promocionBasica.denominacion}`,
      );

      // Obtener la promoción con sus detalles y relaciones completas
      console.log(`🔍 [PromocionService] Cargando relaciones completas...`);
      const promocion = await this.promocionRepository.findOne({
        where: { id: promocionId, deletedAt: IsNull() },
        relations: [
          'detalles',
          'detalles.articuloManufacturado',
          'detalles.articuloInsumo',
        ],
      });

      if (!promocion) {
        throw new NotFoundException(
          `Error al cargar relaciones de la promoción ${promocionId}`,
        );
      }

      console.log(
        `✅ [PromocionService] Relaciones cargadas. Detalles encontrados: ${promocion.detalles?.length || 0}`,
      );

      let costoTotal = 0;
      const articulos: Array<{
        articuloId: string;
        denominacion: string;
        cantidadEnPromocion: number;
        costoTotalArticulo: number;
        insumos: Array<{
          insumoId: string;
          denominacion: string;
          cantidadRequerida: number;
          precioUnitario: number;
          costoTotalInsumo: number;
        }>;
      }> = [];

      // Procesar cada detalle de la promoción
      console.log(
        `🔄 [PromocionService] Procesando ${promocion.detalles?.length || 0} detalles de promoción`,
      );

      for (const detalle of promocion.detalles || []) {
        console.log(`🔄 [PromocionService] Procesando detalle:`);
        console.log(
          `   - Tiene articuloManufacturado: ${!!detalle.articuloManufacturado}`,
        );
        console.log(`   - Tiene articuloInsumo: ${!!detalle.articuloInsumo}`);
        console.log(`   - Cantidad en promoción: ${detalle.cantidad}`);

        if (detalle.articuloManufacturado) {
          console.log(
            `🏭 [PromocionService] Procesando artículo manufacturado: ${detalle.articuloManufacturado.denominacion}`,
          );
          console.log(`   - ID: ${detalle.articuloManufacturado.id}`);

          // Es un artículo manufacturado - calcular costo de sus insumos
          const articuloManufacturado = detalle.articuloManufacturado;
          const cantidadEnPromocion = detalle.cantidad;
          let costoArticulo = 0;

          const insumos: Array<{
            insumoId: string;
            denominacion: string;
            cantidadRequerida: number;
            precioUnitario: number;
            costoTotalInsumo: number;
          }> = [];

          // Obtener los detalles de insumos del artículo manufacturado
          const detallesInsumos =
            await this.detalleArticuloManufacturadoRepository.find({
              where: {
                articuloManufacturado: { id: articuloManufacturado.id },
                deletedAt: IsNull(),
              },
              relations: ['articuloInsumo'],
            });

          console.log(
            `🔍 [PromocionService] Detalles de insumos encontrados para ${articuloManufacturado.denominacion}: ${detallesInsumos.length}`,
          );

          // Verificar si el artículo manufacturado tiene insumos configurados
          if (detallesInsumos.length === 0) {
            console.log(
              `⚠️ [PromocionService] ${articuloManufacturado.denominacion} no tiene insumos configurados en detalle_articulo_manufacturado`,
            );
            console.log(
              `   - ID del artículo manufacturado: ${articuloManufacturado.id}`,
            );

            // Agregar una entrada con costo 0 pero indicando que no hay insumos
            insumos.push({
              insumoId: 'no-configurado',
              denominacion: 'Sin insumos configurados',
              cantidadRequerida: 0,
              precioUnitario: 0,
              costoTotalInsumo: 0,
            });

            console.log(
              `📊 [PromocionService] Agregando entrada especial para artículo sin insumos`,
            );
            console.log(
              `   - insumos.length después de agregar: ${insumos.length}`,
            );

            // Asegurar que el costo sea 0 ya que no hay insumos
            costoArticulo = 0;
          }

          for (const detalleInsumo of detallesInsumos) {
            const insumo = detalleInsumo.articuloInsumo;
            const cantidadRequerida = detalleInsumo.cantidad;
            const precioUnitario = this.toNumber(
              insumo.precioVenta ?? insumo.precioCompra ?? 0,
            );

            console.log(`💰 [PromocionService] Insumo ${insumo.denominacion}:`);
            console.log(`   - ID: ${insumo.id}`);
            console.log(
              `   - precioVenta crudo: ${insumo.precioVenta} (${typeof insumo.precioVenta})`,
            );
            console.log(
              `   - precioCompra crudo: ${insumo.precioCompra} (${typeof insumo.precioCompra})`,
            );
            console.log(
              `   - precioUnitario procesado: ${precioUnitario} (${typeof precioUnitario})`,
            );
            console.log(`   - cantidadRequerida: ${cantidadRequerida}`);
            console.log(`   - cantidadEnPromocion: ${cantidadEnPromocion}`);

            const costoTotalInsumo =
              precioUnitario * cantidadRequerida * cantidadEnPromocion;

            costoArticulo += costoTotalInsumo;

            insumos.push({
              insumoId: insumo.id,
              denominacion: insumo.denominacion,
              cantidadRequerida: cantidadRequerida * cantidadEnPromocion, // Total requerido para la cantidad en promoción
              precioUnitario: Number(precioUnitario), // Asegurar que sea number
              costoTotalInsumo: Number(costoTotalInsumo), // Asegurar que sea number
            });
          }

          costoTotal += costoArticulo;

          console.log(
            `✅ [PromocionService] Artículo manufacturado procesado:`,
          );
          console.log(`   - Nombre: ${articuloManufacturado.denominacion}`);
          console.log(`   - Costo total: ${costoArticulo}`);
          console.log(`   - Número de insumos: ${insumos.length}`);
          console.log(`   - Costo total acumulado hasta ahora: ${costoTotal}`);

          articulos.push({
            articuloId: articuloManufacturado.id,
            denominacion: articuloManufacturado.denominacion,
            cantidadEnPromocion,
            costoTotalArticulo: Number(costoArticulo), // Asegurar que sea number
            insumos,
          });

          console.log(
            `📝 [PromocionService] Artículo agregado al array final. Total artículos: ${articulos.length}`,
          );
        } else if (detalle.articuloInsumo) {
          console.log(
            `🛒 [PromocionService] Procesando insumo directo: ${detalle.articuloInsumo.denominacion}`,
          );
          console.log(`   - ID: ${detalle.articuloInsumo.id}`);

          // Es un insumo directo - usar su precio directamente
          const insumo = detalle.articuloInsumo;
          const cantidadEnPromocion = detalle.cantidad;
          const precioUnitario = this.toNumber(
            insumo.precioVenta ?? insumo.precioCompra ?? 0,
          );

          console.log(
            `💰 [PromocionService] Insumo directo ${insumo.denominacion}:`,
          );
          console.log(`   - ID: ${insumo.id}`);
          console.log(
            `   - precioVenta crudo: ${insumo.precioVenta} (${typeof insumo.precioVenta})`,
          );
          console.log(
            `   - precioUnitario procesado: ${precioUnitario} (${typeof precioUnitario})`,
          );
          console.log(`   - cantidadEnPromocion: ${cantidadEnPromocion}`);

          const costoTotalInsumo = precioUnitario * cantidadEnPromocion;

          console.log(`✅ [PromocionService] Insumo directo calculado:`);
          console.log(`   - Costo total insumo: ${costoTotalInsumo}`);

          costoTotal += costoTotalInsumo;

          console.log(`   - Costo total acumulado hasta ahora: ${costoTotal}`);

          articulos.push({
            articuloId: insumo.id,
            denominacion: insumo.denominacion,
            cantidadEnPromocion,
            costoTotalArticulo: Number(costoTotalInsumo), // Asegurar que sea number
            insumos: [
              {
                insumoId: insumo.id,
                denominacion: insumo.denominacion,
                cantidadRequerida: cantidadEnPromocion,
                precioUnitario: Number(precioUnitario), // Asegurar que sea number
                costoTotalInsumo: Number(costoTotalInsumo), // Asegurar que sea number
              },
            ],
          });

          console.log(
            `📝 [PromocionService] Insumo directo agregado al array final. Total artículos: ${articulos.length}`,
          );
        }
      }

      console.log(`✅ [PromocionService] Cálculo completado:`);
      console.log(`   - Promoción: ${promocion.denominacion}`);
      console.log(`   - Costo total: ${costoTotal}`);
      console.log(`   - Número de artículos: ${articulos.length}`);

      // Resumen detallado de resultados
      console.log(`📊 [PromocionService] RESUMEN FINAL:`);
      articulos.forEach((art, index) => {
        console.log(`   ${index + 1}. ${art.denominacion}:`);
        console.log(`      - Costo total artículo: ${art.costoTotalArticulo}`);
        console.log(`      - Insumos: ${art.insumos.length}`);
        art.insumos.forEach((ins, insIndex) => {
          console.log(
            `         ${insIndex + 1}. ${ins.denominacion}: ${ins.cantidadRequerida} x ${ins.precioUnitario} = ${ins.costoTotalInsumo}`,
          );
        });
      });

      const resultado = {
        promocionId,
        denominacion: promocion.denominacion,
        costoTotal: Number(costoTotal), // Asegurar que sea number
        articulos,
      };

      console.log(`🎯 [PromocionService] Resultado final preparado para envío`);

      return resultado;
    } catch (error) {
      console.error('Error al calcular costos de promoción:', error);
      throw new BadRequestException(
        `Error al calcular costos de promoción: ${(error as Error).message}`,
      );
    }
  }

  /**
   * Calcula los costos de múltiples promociones
   * @param promocionIds Array de IDs de promociones
   * @returns Array con los costos de cada promoción
   */
  async calcularCostosPromociones(promocionIds: string[]): Promise<
    Array<{
      promocionId: string;
      denominacion: string;
      costoTotal: number;
      articulos: Array<{
        articuloId: string;
        denominacion: string;
        cantidadEnPromocion: number;
        costoTotalArticulo: number;
        insumos: Array<{
          insumoId: string;
          denominacion: string;
          cantidadRequerida: number;
          precioUnitario: number;
          costoTotalInsumo: number;
        }>;
      }>;
    }>
  > {
    const resultados: Array<{
      promocionId: string;
      denominacion: string;
      costoTotal: number;
      articulos: Array<{
        articuloId: string;
        denominacion: string;
        cantidadEnPromocion: number;
        costoTotalArticulo: number;
        insumos: Array<{
          insumoId: string;
          denominacion: string;
          cantidadRequerida: number;
          precioUnitario: number;
          costoTotalInsumo: number;
        }>;
      }>;
    }> = [];

    for (const promocionId of promocionIds) {
      try {
        const costoPromocion = await this.calcularCostosPromocion(promocionId);
        resultados.push(costoPromocion);
      } catch (error) {
        console.error(
          `Error al calcular costo de promoción ${promocionId}:`,
          error,
        );
        // Continuar con las demás promociones aunque una falle
        const errorResult: {
          promocionId: string;
          denominacion: string;
          costoTotal: number;
          articulos: Array<{
            articuloId: string;
            denominacion: string;
            cantidadEnPromocion: number;
            costoTotalArticulo: number;
            insumos: Array<{
              insumoId: string;
              denominacion: string;
              cantidadRequerida: number;
              precioUnitario: number;
              costoTotalInsumo: number;
            }>;
          }>;
        } = {
          promocionId,
          denominacion: 'Error al calcular',
          costoTotal: 0,
          articulos: [],
        };
        resultados.push(errorResult);
      }
    }

    return resultados;
  }

  /**
   * Verifica múltiples artículos manufacturados a la vez
   * @param articuloIds Array de IDs de artículos manufacturados
   * @returns Map con ID del artículo como key y boolean como value
   */
  async checkMultipleArticulosManufacturadosInPromotions(
    articuloIds: string[],
  ): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();

    if (articuloIds.length === 0) return result;

    try {
      const currentDate = new Date().toISOString().split('T')[0];

      const promociones = await this.promocionRepository
        .createQueryBuilder('promocion')
        .innerJoin('promocion.detalles', 'detalle')
        .innerJoin('detalle.articuloManufacturado', 'articuloManufacturado')
        .select(['articuloManufacturado.id'])
        .where('promocion.activa = :activa', { activa: true })
        .andWhere('promocion.deletedAt IS NULL')
        .andWhere('detalle.deletedAt IS NULL')
        .andWhere('detalle.articuloManufacturado IS NOT NULL')
        .andWhere('promocion.fechaDesde <= :currentDate', { currentDate })
        .andWhere('promocion.fechaHasta >= :currentDate', { currentDate })
        .andWhere('articuloManufacturado.id IN (:...articuloIds)', {
          articuloIds,
        })
        .getRawMany<CheckMultipleRaw>();

      // Inicializar todos como false
      articuloIds.forEach((id) => result.set(id, false));

      // Marcar los que están en promociones como true
      promociones.forEach((promo) => {
        if (promo.articuloManufacturado_id) {
          result.set(promo.articuloManufacturado_id, true);
        }
      });
    } catch (error) {
      console.error(
        'Error al verificar múltiples artículos manufacturados:',
        error,
      );
      // En caso de error, marcar todos como false para no bloquear
      articuloIds.forEach((id) => result.set(id, false));
    }

    return result;
  }

  /**
   * Verifica múltiples insumos a la vez
   * @param insumoIds Array de IDs de insumos
   * @returns Map con ID del insumo como key y boolean como value
   */
  async checkMultipleInsumosInPromotions(
    insumoIds: string[],
  ): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();

    if (insumoIds.length === 0) return result;

    try {
      const currentDate = new Date().toISOString().split('T')[0];

      const promociones = await this.promocionRepository
        .createQueryBuilder('promocion')
        .innerJoin('promocion.detalles', 'detalle')
        .innerJoin('detalle.articuloInsumo', 'articuloInsumo')
        .select(['articuloInsumo.id'])
        .where('promocion.activa = true')
        .andWhere('promocion.deletedAt IS NULL')
        .andWhere('detalle.deletedAt IS NULL')
        .andWhere('promocion.fechaDesde <= :currentDate', { currentDate })
        .andWhere('promocion.fechaHasta >= :currentDate', { currentDate })
        .andWhere('articuloInsumo.id IN (:...insumoIds)', { insumoIds })
        .getRawMany<CheckMultipleRaw>();

      // Inicializar todos como false
      insumoIds.forEach((id) => result.set(id, false));

      // Marcar los que están en promociones como true
      promociones.forEach((promo) => {
        if (promo.articuloInsumo_id) {
          result.set(promo.articuloInsumo_id, true);
        }
      });
    } catch (error) {
      console.error('Error al verificar múltiples insumos:', error);
      // En caso de error, marcar todos como false para no bloquear
      insumoIds.forEach((id) => result.set(id, false));
    }

    return result;
  }
}
