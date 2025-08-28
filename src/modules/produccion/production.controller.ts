import { Controller, Get, Param } from '@nestjs/common';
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
}
