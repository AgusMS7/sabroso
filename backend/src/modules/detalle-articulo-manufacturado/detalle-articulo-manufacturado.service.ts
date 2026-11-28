import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetalleArticuloManufacturado } from 'src/domain/entities/detalle-articulo-manufacturado.entity';
import {
  CreateDetalleArticuloManufacturadoDto,
  UpdateDetalleArticuloManufacturadoDto,
} from 'src/domain/dtos/detalle-articulo-manufacturado/detalle-articulo-manufacturado.dto';
import { BaseService } from 'src/common/bases/base.service';
import { ArticuloInsumoService } from '../articulo-insumo/articulo-insumo.service';
import { ArticuloManufacturadoService } from '../articulo-manufacturado/articulo-manufacturado.service';
import { ErrorManager } from 'src/common/exception/error.manager';
import { SerializerDetalleArticuloManufacturadoDto } from 'src/domain/dtos/detalle-articulo-manufacturado/serializer-detalle-articulo-manufacturado.dto';
import { UnidadMedidaService } from '../unidad-medida/unidad-medida.service';

// DTO simplificado para crear/actualizar
export class DetalleArticuloManufacturadoSimpleDto {
  id?: string;
  cantidad: number;
  articuloInsumoId: string;
  articuloManufacturadoId: string;
}

// DTO completo con información adicional
export class DetalleArticuloManufacturadoCompleteDto extends SerializerDetalleArticuloManufacturadoDto {
  unidadMedida: {
    id: string;
    denominacion: string;
    abreviatura: string;
  };
}

@Injectable()
export class DetalleArticuloManufacturadoService extends BaseService<
  DetalleArticuloManufacturado,
  CreateDetalleArticuloManufacturadoDto,
  UpdateDetalleArticuloManufacturadoDto
> {
  constructor(
    @InjectRepository(DetalleArticuloManufacturado)
    private readonly detalleArticuloManufacturadoRepository: Repository<DetalleArticuloManufacturado>,
    @Inject(forwardRef(() => ArticuloInsumoService))
    private readonly articuloInsumoService: ArticuloInsumoService,
    @Inject(forwardRef(() => ArticuloManufacturadoService))
    private readonly articuloManufacturadoService: ArticuloManufacturadoService,
    @Inject(forwardRef(() => UnidadMedidaService))
    private readonly unidadMedidaService: UnidadMedidaService,
  ) {
    super(detalleArticuloManufacturadoRepository);
  }

  async getByIdArticuloManufacturado(
    id: string,
  ): Promise<DetalleArticuloManufacturadoCompleteDto[]> {
    try {
      // Verificar que exista el artículo manufacturado
      await this.articuloManufacturadoService.findOne(id);

      // Buscar los detalles
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloManufacturado: { id } },
        relations: [
          'articuloInsumo',
          'articuloInsumo.unidadMedida',
          'articuloManufacturado',
        ],
      });

      // Mapear a DTOs completos
      return detalles.map((detalle) => this.mapToCompleteDto(detalle));
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async saveSimple(
    dto: DetalleArticuloManufacturadoSimpleDto,
  ): Promise<SerializerDetalleArticuloManufacturadoDto> {
    try {
      // Verificar que existan los artículos
      const articuloInsumo = await this.articuloInsumoService.findOne(
        dto.articuloInsumoId,
      );
      const articuloManufacturado =
        await this.articuloManufacturadoService.findOne(
          dto.articuloManufacturadoId,
        );
      // Crear la entidad
      const detalle = this.detalleArticuloManufacturadoRepository.create({
        cantidad: dto.cantidad,
        articuloInsumo,
        articuloManufacturado,
      });

      // Actualizar costo del artículo manufacturado
      const costo = articuloManufacturado.costo || 0;
      const cantidad = dto.cantidad || 0;
      const precioCompra = articuloInsumo.precioCompra || 0;

      articuloManufacturado.costo = costo + cantidad * precioCompra;

      // Crear DTO válido para la actualización
      const updateDto = {
        denominacion: articuloManufacturado.denominacion,
        descripcion: articuloManufacturado.descripcion,
        tiempoEstimadoCocina: articuloManufacturado.tiempoEstimadoCocina,
        costo: articuloManufacturado.costo,
        urlImagen: articuloManufacturado.urlImagen || undefined,
        precioVenta: articuloManufacturado.precioVenta,
        categoriaId: articuloManufacturado.categoria.id,
      };

      await this.articuloManufacturadoService.update(
        articuloManufacturado.id,
        updateDto,
      );

      // Guardar el detalle
      const savedDetalle =
        await this.detalleArticuloManufacturadoRepository.save(detalle);

      // Mapear a DTO
      return this.mapToSerializer(savedDetalle);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async updateSimple(
    dto: DetalleArticuloManufacturadoSimpleDto,
  ): Promise<SerializerDetalleArticuloManufacturadoDto> {
    try {
      if (!dto.id) {
        throw new BadRequestException('El campo id es obligatorio');
      }

      // Verificar que exista el detalle
      const detalle = await this.findOne(dto.id);

      // Verificar que existan los artículos
      const articuloInsumo = await this.articuloInsumoService.findOne(
        dto.articuloInsumoId,
      );
      const articuloManufacturado =
        await this.articuloManufacturadoService.findOne(
          dto.articuloManufacturadoId,
        );

      // Guardar cantidad anterior para cálculos
      const cantidadAnterior = detalle.cantidad || 0;

      // Actualizar detalle
      detalle.cantidad = dto.cantidad;
      detalle.articuloInsumo = articuloInsumo;
      detalle.articuloManufacturado = articuloManufacturado;

      // Actualizar costo del artículo manufacturado
      const costo = articuloManufacturado.costo || 0;
      const cantidadNueva = dto.cantidad || 0;
      const precioCompra = articuloInsumo.precioCompra || 0;

      // Restar costo anterior y sumar nuevo costo
      articuloManufacturado.costo =
        costo - cantidadAnterior * precioCompra + cantidadNueva * precioCompra;

      // Crear DTO válido para la actualización
      const updateDto = {
        denominacion: articuloManufacturado.denominacion,
        descripcion: articuloManufacturado.descripcion,
        tiempoEstimadoCocina: articuloManufacturado.tiempoEstimadoCocina,
        costo: articuloManufacturado.costo,
        urlImagen: articuloManufacturado.urlImagen || undefined,
        precioVenta: articuloManufacturado.precioVenta,
        categoriaId: articuloManufacturado.categoria.id,
      };

      await this.articuloManufacturadoService.update(
        articuloManufacturado.id,
        updateDto,
      );

      // Guardar el detalle actualizado
      const updatedDetalle =
        await this.detalleArticuloManufacturadoRepository.save(detalle);

      // Mapear a DTO
      return this.mapToSerializer(updatedDetalle);
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async hardDelete(id: string): Promise<boolean> {
    try {
      // Verificar que exista el detalle
      const detalle = await this.detalleArticuloManufacturadoRepository.findOne(
        {
          where: { id },
          relations: ['articuloInsumo', 'articuloManufacturado'],
        },
      );

      if (!detalle) {
        throw new NotFoundException(`Detalle con ID ${id} no encontrado`);
      }

      const articuloInsumo = detalle.articuloInsumo;
      const articuloManufacturado = detalle.articuloManufacturado;

      // Actualizar costo del artículo manufacturado
      const costo = articuloManufacturado.costo || 0;
      const cantidad = detalle.cantidad || 0;
      const precioCompra = articuloInsumo.precioCompra || 0;

      articuloManufacturado.costo = Math.max(
        0,
        costo - cantidad * precioCompra,
      );

      // Crear DTO válido para la actualización
      const updateDto = {
        denominacion: articuloManufacturado.denominacion,
        descripcion: articuloManufacturado.descripcion,
        tiempoEstimadoCocina: articuloManufacturado.tiempoEstimadoCocina,
        costo: articuloManufacturado.costo,
        urlImagen: articuloManufacturado.urlImagen || undefined,
        precioVenta: articuloManufacturado.precioVenta,
        categoriaId: articuloManufacturado.categoria.id,
      };

      await this.articuloManufacturadoService.update(
        articuloManufacturado.id,
        updateDto,
      );

      // Eliminar el detalle
      await this.detalleArticuloManufacturadoRepository.remove(detalle);

      return true;
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  async hardDeleteAllByIdArticuloManufacturado(
    idArticuloManufacturado: string,
  ): Promise<void> {
    try {
      const detalles = await this.detalleArticuloManufacturadoRepository.find({
        where: { articuloManufacturado: { id: idArticuloManufacturado } },
        relations: ['articuloManufacturado'],
      });
      if (detalles.length > 0) {
        // Resetear el costo del artículo manufacturado a 0
        const articuloManufacturado = detalles[0].articuloManufacturado;
        articuloManufacturado.costo = 0;

        // Crear DTO válido para la actualización
        const updateDto = {
          denominacion: articuloManufacturado.denominacion,
          descripcion: articuloManufacturado.descripcion,
          tiempoEstimadoCocina: articuloManufacturado.tiempoEstimadoCocina,
          costo: articuloManufacturado.costo,
          urlImagen: articuloManufacturado.urlImagen || undefined,
          precioVenta: articuloManufacturado.precioVenta,
          categoriaId: articuloManufacturado.categoria.id,
        };

        await this.articuloManufacturadoService.update(
          articuloManufacturado.id,
          updateDto,
        );

        // Eliminar todos los detalles
        await this.detalleArticuloManufacturadoRepository.remove(detalles);
      }
    } catch (error) {
      throw ErrorManager.createSignatureError((error as Error).message);
    }
  }

  // Método auxiliar para mapear a DTO
  public mapToSerializer(
    detalle: DetalleArticuloManufacturado,
  ): SerializerDetalleArticuloManufacturadoDto {
    const dto = new SerializerDetalleArticuloManufacturadoDto();
    dto.id = detalle.id;
    dto.cantidad = detalle.cantidad;

    if (detalle.articuloInsumo) {
      dto.articuloInsumo = {
        id: detalle.articuloInsumo.id,
        denominacion: detalle.articuloInsumo.denominacion,
      };
    }

    if (detalle.articuloManufacturado) {
      dto.articuloManufacturado = {
        id: detalle.articuloManufacturado.id,
        denominacion: detalle.articuloManufacturado.denominacion,
      };
    }

    dto.createdAt = new Date(detalle.createdAt);
    return dto;
  }

  // Método auxiliar para mapear a DTO completo con unidad de medida
  private mapToCompleteDto(
    detalle: DetalleArticuloManufacturado,
  ): DetalleArticuloManufacturadoCompleteDto {
    const dto = new DetalleArticuloManufacturadoCompleteDto();
    dto.id = detalle.id;
    dto.cantidad = detalle.cantidad;

    dto.articuloInsumo = {
      id: detalle.articuloInsumo.id,
      denominacion: detalle.articuloInsumo.denominacion,
      precioCompra: detalle.articuloInsumo.precioCompra,
      unidadMedida: detalle.articuloInsumo.unidadMedida,
    };

    dto.articuloManufacturado = {
      id: detalle.articuloManufacturado.id,
      denominacion: detalle.articuloManufacturado.denominacion,
    };

    dto.createdAt = new Date(detalle.createdAt);

    if (detalle.articuloInsumo.unidadMedida) {
      dto.unidadMedida = {
        id: detalle.articuloInsumo.unidadMedida.id,
        denominacion: detalle.articuloInsumo.unidadMedida.denominacion,
        abreviatura: detalle.articuloInsumo.unidadMedida.abreviatura,
      };
    }

    return dto;
  }
}
