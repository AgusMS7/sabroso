import { Controller, Get, Param, Query } from '@nestjs/common';
import { ArticuloManufacturadoService } from '../articulo-manufacturado/articulo-manufacturado.service';
import { PromocionService } from '../promocion/promocion.service';
import { ArticuloInsumoService } from '../articulo-insumo/articulo-insumo.service';

@Controller('produccion')
export class ProductionController {
  constructor(
    private readonly manufacturadoService: ArticuloManufacturadoService,
    private readonly promocionService: PromocionService,
    private readonly insumoService: ArticuloInsumoService,
  ) {}

  @Get('capacidad/:sucursalId')
  async getResumen(@Param('sucursalId') sucursalId: string) {
    const [manufacturados, promociones, insumosVendibles] = await Promise.all([
      this.manufacturadoService.listManufacturadoCapacitySummary(sucursalId),
      this.promocionService.resumenCapacidadPromociones(sucursalId),
      this.insumoService.listInsumosVendiblesCapacityBySucursal(sucursalId),
    ]);
    return {
      manufacturados,
      promociones,
      insumosVendibles,
      generadoEn: new Date().toISOString(),
    };
  }

  // Ranking consolidado: manufacturados, promociones e insumos vendibles
  @Get('ranking/:sucursalId')
  async getRanking(
    @Param('sucursalId') sucursalId: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    const desdeDate = desde ? new Date(desde) : undefined;
    const hastaDate = hasta ? new Date(hasta) : undefined;

    const [manufacturados, promociones, insumosVendibles] = await Promise.all([
      this.manufacturadoService.rankingBySucursal(sucursalId, desdeDate, hastaDate),
      this.promocionService.rankingPromocionesBySucursal?.(sucursalId, desdeDate, hastaDate) || [],
      this.insumoService.rankingInsumosVendiblesBySucursal?.(sucursalId, desdeDate, hastaDate) || [],
    ]);
  console.log('[ProductionController] manufacturados:', manufacturados.length);
  console.log('[ProductionController] promociones:', promociones.length);
  console.log('[ProductionController] insumosVendibles:', insumosVendibles.length);

    return {
      sucursalId,
      periodo: {
        desde: desdeDate?.toISOString() || null,
        hasta: hastaDate?.toISOString() || null,
      },
      manufacturados,
      promociones,
      insumosVendibles,
      generadoEn: new Date().toISOString(),
    };
  }
}
