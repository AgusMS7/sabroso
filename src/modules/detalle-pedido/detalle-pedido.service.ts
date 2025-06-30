import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In } from 'typeorm';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { CreateDetallePedidoDto, DetallePedidoSimpleDto, UpdateDetallePedidoDto } from 'src/domain/dtos/detalle-pedido/detalle-pedido.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { Pedido } from 'src/domain/entities/pedido.entity';
import { toDto, toDtoList } from 'src/common/util/transform-dto.util';
import { SerializerDetallePedidoDto } from 'src/domain/dtos/detalle-pedido/serializer-detalle-pedido.dto';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { ArticuloManufacturado } from 'src/domain/entities/articulo-manufacturado.entity';

@Injectable()
export class DetallePedidoService extends BaseService<DetallePedido, CreateDetallePedidoDto, UpdateDetallePedidoDto> {
  constructor(
    @InjectRepository(DetallePedido)
    private readonly detallePedidoRepository: Repository<DetallePedido>,
    @InjectRepository(Pedido)
    private readonly pedidoRepository: Repository<Pedido>,
    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,
    @InjectRepository(ArticuloManufacturado)
    private readonly articuloManufacturadoRepository: Repository<ArticuloManufacturado>,
  ) {
    super(detallePedidoRepository);
  }

  /**
   * Obtiene los detalles simplificados de un pedido
   */
  async getByPedido(pedido: Pedido): Promise<DetallePedidoSimpleDto[]> {
    return this.getByPedidoId(pedido.id);
  }

  /**
   * Obtiene los detalles simplificados de un pedido por su ID
   */
  async getByPedidoId(pedidoId: string): Promise<DetallePedidoSimpleDto[]> {
    try {
      const detalles = await this.detallePedidoRepository.find({
        where: { 
          pedido: { id: pedidoId },
          deletedAt: IsNull()
        },
        relations: ['articuloManufacturado', 'articuloInsumo'],
        order: { createdAt: 'ASC' }
      });

      if (!detalles.length) {
        return [];
      }

      return this.toDtoListWithCache(detalles);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene los detalles de múltiples pedidos en una sola consulta
   * Mejora el rendimiento cuando se necesita obtener detalles de varios pedidos
   */
  async getByPedidoIds(pedidoIds: string[]): Promise<Map<string, DetallePedidoSimpleDto[]>> {
    try {
      if (!pedidoIds.length) {
        return new Map();
      }

      const detalles = await this.detallePedidoRepository.find({
        where: { 
          pedido: { id: In(pedidoIds) },
          deletedAt: IsNull()
        },
        relations: ['articuloManufacturado', 'articuloInsumo', 'pedido'],
        order: { createdAt: 'ASC' }
      });

      // Agrupamos por pedidoId
      const detallePorPedido = new Map<string, DetallePedido[]>();
      
      for (const detalle of detalles) {
        const pedidoId = detalle.pedido.id;
        if (!detallePorPedido.has(pedidoId)) {
          detallePorPedido.set(pedidoId, []);
        }
        detallePorPedido.get(pedidoId)?.push(detalle);
      }

      // Convertimos cada grupo a DTOs
      const resultado = new Map<string, DetallePedidoSimpleDto[]>();
      
      for (const [pedidoId, detallesList] of detallePorPedido.entries()) {
        resultado.set(pedidoId, this.toDtoListWithCache(detallesList));
      }

      return resultado;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Transforma a DTOs con caché para mejorar rendimiento
   */
  private toDtoListWithCache(detalles: DetallePedido[]): DetallePedidoSimpleDto[] {
    return toDtoList(DetallePedidoSimpleDto, detalles.map(detalle => ({
      id: detalle.id,
      cantidad: detalle.cantidad,
      subtotal: detalle.subtotal,
      subtotalCosto: detalle.subtotalCosto,
      articuloManufacturado: detalle.articuloManufacturado ? {
        id: detalle.articuloManufacturado.id,
        denominacion: detalle.articuloManufacturado.denominacion,
        precioVenta: detalle.articuloManufacturado.precioVenta || 0,
        urlImagen: detalle.articuloManufacturado.urlImagen
      } : undefined,
      articuloInsumo: detalle.articuloInsumo ? {
        id: detalle.articuloInsumo.id,
        denominacion: detalle.articuloInsumo.denominacion,
        precioVenta: detalle.articuloInsumo.precioCompra || 0
      } : undefined
    })));
  }

  /**
   * Determina si un pedido tiene algún artículo específico
   */
  async pedidoContainsArticulo(pedidoId: string, articuloId: string): Promise<boolean> {
    try {
      const count = await this.detallePedidoRepository.count({
        where: [
          { 
            pedido: { id: pedidoId }, 
            articuloManufacturado: { id: articuloId },
            deletedAt: IsNull()
          },
          { 
            pedido: { id: pedidoId }, 
            articuloInsumo: { id: articuloId },
            deletedAt: IsNull()
          }
        ]
      });
      
      return count > 0;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Calcula totales para un pedido (útil para verificaciones)
   */
  async calcularTotalesPedido(pedidoId: string): Promise<{ total: number, totalCosto: number }> {
    try {
      const detalles = await this.getByPedidoId(pedidoId);
      
      let total = 0;
      let totalCosto = 0;
      
      for (const detalle of detalles) {
        total += detalle.subtotal;
        totalCosto += detalle.subtotalCosto || 0;
      }
      
      return { total, totalCosto };
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crea múltiples detalles de pedido en una sola operación
   */
  async createBulk(dtos: CreateDetallePedidoDto[]): Promise<SerializerDetallePedidoDto[]> {
    try {
      if (!dtos.length) {
        return [];
      }

      const pedidoId = dtos[0].pedidoId;
      
      // Verificar que todos los detalles pertenezcan al mismo pedido
      if (!dtos.every(dto => dto.pedidoId === pedidoId)) {
        throw new BadRequestException('Todos los detalles deben pertenecer al mismo pedido');
      }

      // Verificar que exista el pedido
      const pedido = await this.pedidoRepository.findOne({
        where: { id: pedidoId, deletedAt: IsNull() }
      });

      if (!pedido) {
        throw new NotFoundException(`Pedido con ID ${pedidoId} no encontrado`);
      }

      // Crear entidades de detalles
      const detallesToCreate: DetallePedido[] = [];

      for (const dto of dtos) {
        const detalle = this.detallePedidoRepository.create({
          cantidad: dto.cantidad,
          subtotal: dto.subtotal,
          subtotalCosto: dto.subtotalCosto,
          pedido
        });

        // Asignar artículo correspondiente
        if (dto.articuloManufacturadoId) {
          const articuloManufacturado = await this.articuloManufacturadoRepository.findOne({
            where: { id: dto.articuloManufacturadoId, deletedAt: IsNull() }
          });
          
          if (!articuloManufacturado) {
            throw new NotFoundException(`Artículo Manufacturado con ID ${dto.articuloManufacturadoId} no encontrado`);
          }
          
          detalle.articuloManufacturado = articuloManufacturado;
        } else if (dto.articuloInsumoId) {
          const articuloInsumo = await this.articuloInsumoRepository.findOne({
            where: { id: dto.articuloInsumoId, deletedAt: IsNull() }
          });
          
          if (!articuloInsumo) {
            throw new NotFoundException(`Artículo Insumo con ID ${dto.articuloInsumoId} no encontrado`);
          }
          
          detalle.articuloInsumo = articuloInsumo;
        } else {
          throw new BadRequestException('Debe especificar un artículo manufacturado o un artículo insumo');
        }

        detallesToCreate.push(detalle);
      }

      // Guardar detalles
      const savedDetalles = await this.detallePedidoRepository.save(detallesToCreate);

      // Actualizar totales del pedido
      const { total, totalCosto } = await this.calcularTotalesPedido(pedidoId);
      
      await this.pedidoRepository.update(pedidoId, {
        total,
        totalCosto
      });

      // Transformar a DTOs
      return savedDetalles.map(detalle => this.mapToSerializerDto(detalle));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Actualiza la cantidad de un detalle y recalcula subtotales
   */
  async actualizarCantidad(id: string, cantidad: number): Promise<SerializerDetallePedidoDto> {
    try {
      if (cantidad <= 0) {
        throw new BadRequestException('La cantidad debe ser mayor a cero');
      }

      // Obtener detalle
      const detalle = await this.detallePedidoRepository.findOne({
        where: { id, deletedAt: IsNull() },
        relations: ['articuloManufacturado', 'articuloInsumo', 'pedido']
      });

      if (!detalle) {
        throw new NotFoundException(`Detalle con ID ${id} no encontrado`);
      }

      // Calcular nuevos subtotales
      const precioUnitario = detalle.subtotal / detalle.cantidad;
      const costoUnitario = detalle.subtotalCosto / detalle.cantidad;
      
      detalle.cantidad = cantidad;
      detalle.subtotal = precioUnitario * cantidad;
      detalle.subtotalCosto = costoUnitario * cantidad;

      // Guardar cambios
      const updatedDetalle = await this.detallePedidoRepository.save(detalle);

      // Actualizar totales del pedido
      const { total, totalCosto } = await this.calcularTotalesPedido(detalle.pedido.id);
      
      await this.pedidoRepository.update(detalle.pedido.id, {
        total,
        totalCosto
      });

      return this.mapToSerializerDto(updatedDetalle);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Elimina todos los detalles de un pedido
   */
  async eliminarPorPedido(pedidoId: string): Promise<void> {
    try {
      // Verificar que exista el pedido
      const pedido = await this.pedidoRepository.findOne({
        where: { id: pedidoId, deletedAt: IsNull() }
      });

      if (!pedido) {
        throw new NotFoundException(`Pedido con ID ${pedidoId} no encontrado`);
      }

      // Obtener detalles
      const detalles = await this.detallePedidoRepository.find({
        where: { pedido: { id: pedidoId }, deletedAt: IsNull() }
      });

      if (detalles.length > 0) {
        // Soft delete de los detalles
        await this.detallePedidoRepository.softRemove(detalles);
        
        // Actualizar totales del pedido
        await this.pedidoRepository.update(pedidoId, {
          total: 0,
          totalCosto: 0
        });
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea una entidad a su serializer DTO
   */
  mapToSerializerDto(detalle: DetallePedido): SerializerDetallePedidoDto {
    const dto = new SerializerDetallePedidoDto();
    dto.id = detalle.id;
    dto.cantidad = detalle.cantidad;
    dto.subtotal = detalle.subtotal;
    dto.subtotalCosto = detalle.subtotalCosto;
    dto.createdAt = new Date(detalle.createdAt);
    
    if (detalle.pedido) {
      dto.pedido = {
        id: detalle.pedido.id,
        numero: detalle.pedido.id.slice(0, 8).toUpperCase() // Simplificación para ejemplo
      };
    }
    
    if (detalle.articuloManufacturado) {
      dto.articuloManufacturado = {
        id: detalle.articuloManufacturado.id,
        denominacion: detalle.articuloManufacturado.denominacion
      };
    }
    
    if (detalle.articuloInsumo) {
      dto.articuloInsumo = {
        id: detalle.articuloInsumo.id,
        denominacion: detalle.articuloInsumo.denominacion
      };
    }
    
    return dto;
  }
}