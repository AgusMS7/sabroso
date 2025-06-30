import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CargaStockInsumo } from 'src/domain/entities/carga-stock-insumo.entity';
import { ArticuloInsumo } from 'src/domain/entities/articulo-insumo.entity';
import { CreateCargaStockInsumoDto } from 'src/domain/dtos/carga-stock-insumo/carga-stock-insumo.dto';
import { CargaStockInsumoSerializerDto } from 'src/domain/dtos/carga-stock-insumo/carga-stock-insumo-serializer.dto';
import { BaseService } from 'src/common/bases/base.service';

@Injectable()
export class CargaStockInsumoService extends BaseService<CargaStockInsumo, CreateCargaStockInsumoDto, CargaStockInsumoSerializerDto> {
  constructor(
    @InjectRepository(CargaStockInsumo)
    private readonly cargaStockInsumoRepository: Repository<CargaStockInsumo>,
    @InjectRepository(ArticuloInsumo)
    private readonly articuloInsumoRepository: Repository<ArticuloInsumo>,
    private readonly dataSource: DataSource,
  ) {
    super(cargaStockInsumoRepository);
  }

  async create(createDto: CreateCargaStockInsumoDto): Promise<CargaStockInsumo> {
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
      articuloInsumo.stockActual = Number(articuloInsumo.stockActual) + Number(cantidad);
      articuloInsumo.precioCompra = Number(precioCompraMomento);
      await queryRunner.manager.save(ArticuloInsumo, articuloInsumo);

      const nuevaCarga = this.cargaStockInsumoRepository.create({
        ...createDto,
        articuloInsumo,
      });
      cargaGuardada = await queryRunner.manager.save(CargaStockInsumo, nuevaCarga);
      
      await queryRunner.commitTransaction();
      
      return cargaGuardada;

    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error en CargaStockInsumoService.create:', error);
      throw error;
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