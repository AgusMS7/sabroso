import { Controller, Get, Param, Query } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ArticuloManufacturadoService } from '../articulo-manufacturado/articulo-manufacturado.service';
import { PromocionService } from '../promocion/promocion.service';
import { ArticuloInsumoService } from '../articulo-insumo/articulo-insumo.service';

interface GananciaTotalRow {
  totalVentas: number | string;
  totalCostos: number | string;
  totalGanancia: number | string;
}

interface RangoRow {
  desde: string | Date | null;
  hasta: string | Date | null;
}

interface GananciaPorPeriodoRow {
  periodo: string;
  totalVentas: number | string;
  totalCostos: number | string;
  totalGanancia: number | string;
  fecha_inicio?: string | Date | null;
  fecha_fin?: string | Date | null;
}

@Controller('produccion')
export class ProductionController {
  constructor(
    private readonly manufacturadoService: ArticuloManufacturadoService,
    private readonly promocionService: PromocionService,
    private readonly insumoService: ArticuloInsumoService,
    private readonly dataSource: DataSource,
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
      this.manufacturadoService.rankingBySucursal(
        sucursalId,
        desdeDate,
        hastaDate,
      ),
      this.promocionService.rankingPromocionesBySucursal(
        sucursalId,
        desdeDate,
        hastaDate,
      ),
      this.insumoService.rankingInsumosVendiblesBySucursal(
        sucursalId,
        desdeDate,
        hastaDate,
      ),
    ]);
    console.log(
      '[ProductionController] manufacturados:',
      manufacturados.length,
    );
    console.log('[ProductionController] promociones:', promociones.length);
    console.log(
      '[ProductionController] insumosVendibles:',
      insumosVendibles.length,
    );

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

  // Ganancias agregadas por día (ventas - costos) considerando manufacturados, promociones e insumos
  @Get('ganancias/:sucursalId')
  async getGananciasPorDia(
    @Param('sucursalId') sucursalId: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('granularidad')
    granularidad: 'dia' | 'semana' | 'mes' | 'total' = 'dia',
  ) {
    const desdeDate = desde
      ? new Date(desde)
      : new Date(new Date().setDate(new Date().getDate() - 30));
    const hastaDate = hasta ? new Date(hasta) : new Date();
    desdeDate.setHours(0, 0, 0, 0);
    hastaDate.setHours(23, 59, 59, 999);

    // Usar QueryBuilder para respetar mapping de columnas (subtotalCosto -> subtotal_costo)
    let selectPeriodo: string;
    let groupBy: string;
    let orderBy: string;
    let extraSelect = '';

    if (granularidad === 'total') {
      const rawTotal = `SELECT
          COALESCE(SUM(dp.subtotal),0) as "totalVentas",
          COALESCE(SUM(dp.subtotal_costo),0) as "totalCostos",
          COALESCE(SUM(dp.subtotal) - SUM(dp.subtotal_costo),0) as "totalGanancia"
        FROM detalle_pedido dp
        INNER JOIN pedido p ON p.id = dp.id_pedido
        WHERE p.id_sucursal = $1
          AND p.deleted_at IS NULL
          AND dp.deleted_at IS NULL`;
      const rawRango = `SELECT MIN(p.created_at) as desde, MAX(p.created_at) as hasta FROM pedido p WHERE p.id_sucursal=$1 AND p.deleted_at IS NULL`;
      let res: GananciaTotalRow[] = [];
      let rango: RangoRow[] = [];
      try {
        [res, rango] = await Promise.all([
          this.dataSource.query<GananciaTotalRow[]>(rawTotal, [sucursalId]),
          this.dataSource.query<RangoRow[]>(rawRango, [sucursalId]),
        ]);
      } catch (e) {
        console.error(
          '[ProductionController] Error ejecutando query total ganancias:',
          e,
        );
        throw e instanceof Error ? e : new Error(String(e));
      }
      const row = res[0] || {
        totalVentas: 0,
        totalCostos: 0,
        totalGanancia: 0,
      };
      const totalVentas = Number(row.totalVentas) || 0;
      const totalCostos = Number(row.totalCostos) || 0;
      const totalGanancia = Number(row.totalGanancia) || 0;
      const minFecha = rango[0]?.desde
        ? new Date(rango[0].desde).toISOString()
        : null;
      const maxFecha = rango[0]?.hasta
        ? new Date(rango[0].hasta).toISOString()
        : null;
      return {
        sucursalId,
        periodo: { desde: minFecha, hasta: maxFecha },
        dias: [
          {
            periodo: 'total',
            fecha: 'total',
            label: 'Total Histórico',
            totalVentas,
            totalCostos,
            totalGanancia,
            margen: totalVentas ? (totalGanancia / totalVentas) * 100 : 0,
          },
        ],
        generadoEn: new Date().toISOString(),
      };
    }

    switch (granularidad) {
      case 'semana': {
        // Semana ISO: usamos date_trunc('week', ...) para agrupar y to_char para etiqueta base (YYYY-IW)
        selectPeriodo = "to_char(date_trunc('week', p.created_at), 'YYYY-IW')"; // ejemplo 2025-36
        groupBy = "date_trunc('week', p.created_at)";
        orderBy = 'periodo_dt';
        extraSelect =
          ", date_trunc('week', p.created_at) as periodo_dt, MIN(p.created_at)::date as fecha_inicio, MAX(p.created_at)::date as fecha_fin";
        break;
      }
      case 'mes': {
        selectPeriodo = "to_char(date_trunc('month', p.created_at), 'YYYY-MM')";
        groupBy = "date_trunc('month', p.created_at)";
        orderBy = 'periodo_dt';
        extraSelect = ", date_trunc('month', p.created_at) as periodo_dt";
        break;
      }
      case 'dia':
      default: {
        selectPeriodo = "to_char(p.created_at, 'YYYY-MM-DD')";
        groupBy = "to_char(p.created_at, 'YYYY-MM-DD')"; // agrupamos por la cadena formateada
        orderBy = 'periodo';
        break;
      }
    }

    const rawQuery = `SELECT
        ${selectPeriodo} as periodo,
        COALESCE(SUM(dp.subtotal),0) as "totalVentas",
        COALESCE(SUM(dp.subtotal_costo),0) as "totalCostos",
        COALESCE(SUM(dp.subtotal) - SUM(dp.subtotal_costo),0) as "totalGanancia"
        ${extraSelect}
      FROM detalle_pedido dp
      INNER JOIN pedido p ON p.id = dp.id_pedido
      WHERE p.id_sucursal = $1
        AND p.created_at BETWEEN $2 AND $3
        AND p.deleted_at IS NULL
        AND dp.deleted_at IS NULL
      GROUP BY ${groupBy}${granularidad !== 'dia' ? ', periodo_dt' : ''}
      ORDER BY ${orderBy} ASC`;

    let rows: GananciaPorPeriodoRow[] = [];
    try {
      rows = await this.dataSource.query<GananciaPorPeriodoRow[]>(rawQuery, [
        sucursalId,
        desdeDate,
        hastaDate,
      ]);
    } catch (e) {
      console.error(
        '[ProductionController] Error ejecutando query ganancias:',
        e,
      );
      throw e instanceof Error ? e : new Error(String(e));
    }

    const mesesNombres = [
      'Ene',
      'Feb',
      'Mar',
      'Abr',
      'May',
      'Jun',
      'Jul',
      'Ago',
      'Sep',
      'Oct',
      'Nov',
      'Dic',
    ];

    const dias = rows.map((r) => {
      const totalVentas = Number(r.totalVentas) || 0;
      const totalCostos = Number(r.totalCostos) || 0;
      const totalGanancia = Number(r.totalGanancia) || 0;
      let label: string = r.periodo;
      if (granularidad === 'semana') {
        const [year, week] = String(r.periodo).split('-');
        label = `Sem ${week} ${year}`;
      } else if (granularidad === 'mes') {
        const [y, m] = r.periodo.split('-');
        label = `${mesesNombres[Number(m) - 1]} ${y}`;
      }
      return {
        periodo: r.periodo,
        fecha: r.periodo, // clave cruda (YYYY-MM-DD / YYYY-IW / YYYY-MM)
        label,
        totalVentas,
        totalCostos,
        totalGanancia,
        margen: totalVentas ? (totalGanancia / totalVentas) * 100 : 0,
        fecha_inicio: r.fecha_inicio
          ? new Date(r.fecha_inicio).toISOString()
          : undefined,
        fecha_fin: r.fecha_fin
          ? new Date(r.fecha_fin).toISOString()
          : undefined,
      };
    });

    return {
      sucursalId,
      periodo: {
        desde: desdeDate.toISOString(),
        hasta: hastaDate.toISOString(),
      },
      dias,
      generadoEn: new Date().toISOString(),
    };
  }
}
