import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CargaStockInsumo } from 'src/domain/entities/carga-stock-insumo.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { CreateCargaStockInsumoDto } from 'src/domain/dtos/carga-stock-insumo/carga-stock-insumo.dto';
import { CargaStockInsumoSerializerDto } from 'src/domain/dtos/carga-stock-insumo/carga-stock-insumo-serializer.dto';
import { BaseService } from 'src/common/bases/base.service';

@Injectable()
export class CargaStockInsumoService extends BaseService<
  CargaStockInsumo,
  CreateCargaStockInsumoDto,
  CargaStockInsumoSerializerDto
> {
  constructor(
    @InjectRepository(CargaStockInsumo)
    private readonly cargaStockInsumoRepository: Repository<CargaStockInsumo>,
    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,
    private readonly dataSource: DataSource,
  ) {
    super(cargaStockInsumoRepository);
  }

  async create(
    createDto: CreateCargaStockInsumoDto,
  ): Promise<CargaStockInsumo> {
    const { articuloInsumoId, cantidad, precioCompraMomento } = createDto;

    const articuloInsumo = await this.articuloInsumoRepository.findOne({
      where: { id: articuloInsumoId },
    });

    if (!articuloInsumo) {
      throw new NotFoundException(
        `Artículo insumo con ID "${articuloInsumoId}" no encontrado.`,
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let cargaGuardada: CargaStockInsumo;

    try {
      // Obtener valores actuales
      const stockActualAnterior = Number(articuloInsumo.stockActual);
      const precioActualAnterior = Number(articuloInsumo.precioCompra);
      const cantidadNueva = Number(cantidad);
      const precioNuevo = Number(precioCompraMomento);

      // Calcular nuevo stock
      const stockNuevo = stockActualAnterior + cantidadNueva;

      // Calcular promedio ponderado del precio de compra
      let precioPromedioPonderado: number;

      if (stockActualAnterior <= 0) {
        // Si no hay stock anterior, usar el precio nuevo
        precioPromedioPonderado = precioNuevo;
        console.log(
          `📊 [Cálculo Promedio] Stock anterior era 0, usando precio nuevo: $${precioNuevo}`,
        );
      } else {
        // Calcular promedio ponderado
        const valorStockAnterior = stockActualAnterior * precioActualAnterior;
        const valorStockNuevo = cantidadNueva * precioNuevo;
        const valorTotalStock = valorStockAnterior + valorStockNuevo;

        precioPromedioPonderado = valorTotalStock / stockNuevo;

        console.log(`📊 [Cálculo Promedio Ponderado]:`);
        console.log(
          `   Stock anterior: ${stockActualAnterior} @ $${precioActualAnterior} = $${valorStockAnterior.toFixed(2)}`,
        );
        console.log(
          `   Stock nuevo: ${cantidadNueva} @ $${precioNuevo} = $${valorStockNuevo.toFixed(2)}`,
        );
        console.log(
          `   Total: ${stockNuevo} @ $${precioPromedioPonderado.toFixed(2)} = $${valorTotalStock.toFixed(2)}`,
        );
      }

      // Actualizar el insumo con los nuevos valores
      articuloInsumo.stockActual = stockNuevo;
      articuloInsumo.precioCompra = Number(precioPromedioPonderado.toFixed(2));

      console.log(`✅ [Stock Actualizado] ${articuloInsumo.denominacion}:`);
      console.log(`   Stock: ${stockActualAnterior} → ${stockNuevo}`);
      console.log(
        `   Precio: $${precioActualAnterior} → $${articuloInsumo.precioCompra}`,
      );

      await queryRunner.manager.save(ArticuloInsumo, articuloInsumo);

      const nuevaCarga = this.cargaStockInsumoRepository.create({
        ...createDto,
        articuloInsumo,
      });
      cargaGuardada = await queryRunner.manager.save(
        CargaStockInsumo,
        nuevaCarga,
      );

      await queryRunner.commitTransaction();

      return cargaGuardada;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error en CargaStockInsumoService.create:', error);
      throw error instanceof Error ? error : new Error(String(error));
    } finally {
      await queryRunner.release();
    }
  }

  // NOTA: Los métodos findOne, findAll, update y remove se heredan de BaseService
  // Si se necesita una lógica particular para update (que no debería ser común para este caso de uso)
  // o remove, se pueden sobreescribir aquí.
  // Por el momento, no parece necesario sobreescribir update o remove,
  // ya que una "carga de stock" es un registro histórico.
  // Si se quisiera "revertir" una carga, se debería crear un asiento de ajuste negativo.
}
