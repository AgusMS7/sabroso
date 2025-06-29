import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetalleFactura } from 'src/domain/entities/detalle-factura.entity';
import { CreateDetalleFacturaDto, UpdateDetalleFacturaDto } from 'src/domain/dtos/detalle-factura/detalle-factura.dto';
import { SerializerDetalleFacturaDto } from 'src/domain/dtos/detalle-factura/serializer-detalle-factura.dto';
import { BaseService } from 'src/common/bases/base.service';
import { DetallePedido } from 'src/domain/entities/detalle-pedido.entity';
import { Factura } from 'src/domain/entities/factura.entity';
import { ErrorManager } from 'src/common/exception/error.manager';

@Injectable()
export class DetalleFacturaService extends BaseService<DetalleFactura, CreateDetalleFacturaDto, UpdateDetalleFacturaDto> {
  constructor(
    @InjectRepository(DetalleFactura)
    private readonly detalleFacturaRepository: Repository<DetalleFactura>,
  ) {
    super(detalleFacturaRepository);
  }

  /**
   * Crea un detalle de factura a partir de un detalle de pedido
   */
  async saveDetalleFromPedido(detallePedido: DetallePedido, factura: Factura): Promise<DetalleFactura> {
    try {
      // Crear nueva instancia de detalle factura
      const detalleFactura = this.detalleFacturaRepository.create({
        factura: factura,
        cantidad: detallePedido.cantidad,
        subtotal: detallePedido.subtotal,
        subtotalCosto: detallePedido.subtotalCosto || 0
      });

      // Asignar artículo correspondiente (manufacturado o insumo)
      if (detallePedido.articuloManufacturado) {
        detalleFactura.articuloManufacturado = detallePedido.articuloManufacturado;
      } else if (detallePedido.articuloInsumo) {
        detalleFactura.articuloInsumo = detallePedido.articuloInsumo;
      } else {
        throw new BadRequestException('Un detalle factura debe hacer referencia a un artículo manufacturado o a un artículo insumo.');
      }

      // Guardar el detalle
      return await this.detalleFacturaRepository.save(detalleFactura);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Obtiene todos los detalles de una factura específica
   */
  async getDetallesByFacturaId(facturaId: string): Promise<SerializerDetalleFacturaDto[]> {
    try {
      const detalles = await this.detalleFacturaRepository.find({
        where: { factura: { id: facturaId } },
        relations: ['factura', 'articuloManufacturado', 'articuloInsumo']
      });

      if (!detalles.length) {
        throw new NotFoundException(`No se encontraron detalles para la factura con ID ${facturaId}`);
      }

      return detalles.map(detalle => this.mapToDto(detalle));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Crea un detalle de factura a partir del DTO
   */
  async createDetalle(dto: CreateDetalleFacturaDto): Promise<SerializerDetalleFacturaDto> {
    try {
      if (!dto.articuloInsumoId && !dto.articuloManufacturadoId) {
        throw new BadRequestException('Debe especificar un artículo insumo o un artículo manufacturado');
      }

      if (dto.articuloInsumoId && dto.articuloManufacturadoId) {
        throw new BadRequestException('No puede especificar ambos tipos de artículos a la vez');
      }

      const detalle = await super.create(dto as any);
      return this.mapToDto(await this.findOne(detalle.id));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  /**
   * Mapea una entidad DetalleFactura a su DTO correspondiente
   */
  mapToDto(detalle: DetalleFactura): SerializerDetalleFacturaDto {
    const dto = new SerializerDetalleFacturaDto();
    dto.id = detalle.id;
    dto.cantidad = detalle.cantidad;
    dto.subtotal = detalle.subtotal;
    dto.subtotalCosto = detalle.subtotalCosto;
    dto.createdAt = new Date(detalle.createdAt);

    if (detalle.factura) {
      dto.factura = {
        id: detalle.factura.id,
        fechaFacturacion: detalle.factura.fechaFacturacion
      };
    }

    if (detalle.articuloInsumo) {
      dto.articuloInsumo = {
        id: detalle.articuloInsumo.id,
        denominacion: detalle.articuloInsumo.denominacion
      };
    }

    if (detalle.articuloManufacturado) {
      dto.articuloManufacturado = {
        id: detalle.articuloManufacturado.id,
        denominacion: detalle.articuloManufacturado.denominacion
      };
    }

    return dto;
  }
}