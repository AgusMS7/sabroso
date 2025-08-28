import React, { useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalculator, faShoppingCart, faTag, faInfoCircle, faExclamationTriangle, faCheckCircle, faStore, faGlobe } from '@fortawesome/free-solid-svg-icons';
import { ArticuloManufacturadoDto } from '../../Interfaces/ABM/ArticuloManufacturado';
import { SucursalDto } from '../../Interfaces/ABM/Sucursal';
import { formatearPrecio } from '../../Utils/CalculosUtils';
import { formatearSoloFecha } from '../../Utils/DateUtils';

interface DetallePromocion {
  articuloManufacturadoId?: string;
  articuloInsumoId?: string; // nuevo para insumos vendibles
  cantidad: number;
}

interface PromocionSummaryPanelProps {
  detalles: DetallePromocion[];
  articulosDisponibles: ArticuloManufacturadoDto[];
  insumosSeleccionados?: { insumoId: string; cantidad: number }[]; // lista opcional
  insumosDisponibles?: { id: string; denominacion: string; precioVenta?: number; costo?: number }[];
  tipoPromocion: 'PRECIO_FIJO' | 'DESCUENTO';
  precioPromocional?: number;
  selectedSucursales: string[];
  sucursales: SucursalDto[];
  denominacion: string;
  fechaDesde: string;
  fechaHasta: string;
}

export const PromocionSummaryPanel: React.FC<PromocionSummaryPanelProps> = ({
  detalles,
  articulosDisponibles,
  insumosSeleccionados = [],
  insumosDisponibles = [],
  tipoPromocion,
  precioPromocional,
  selectedSucursales,
  sucursales,
  denominacion,
  fechaDesde,
  fechaHasta,
}) => {
  const calculoPromocion = useMemo(() => {
    // Obtener artículos seleccionados con sus datos
    const manufacturadosSeleccionados = detalles
      .filter(d => d.articuloManufacturadoId)
      .map((detalle) => {
        const articulo = articulosDisponibles.find((a) => a.id === detalle.articuloManufacturadoId);
        return {
          tipo: 'MANUFACTURADO' as const,
          articulo,
          cantidad: detalle.cantidad,
          subtotal: articulo ? Number(articulo.precioVenta || 0) * detalle.cantidad : 0,
          costoTotal: articulo ? Number(articulo.costo || 0) * detalle.cantidad : 0,
        };
      })
      .filter((item) => item.articulo);

    const insumosSel = insumosSeleccionados
      .map(det => {
        const insumo = insumosDisponibles.find(i => i.id === det.insumoId);
        return {
          tipo: 'INSUMO' as const,
            articulo: insumo ? { denominacion: insumo.denominacion, precioVenta: insumo.precioVenta, costo: insumo.costo } : undefined,
          cantidad: det.cantidad,
          subtotal: insumo ? Number(insumo.precioVenta || 0) * det.cantidad : 0,
          costoTotal: insumo ? Number(insumo.costo || 0) * det.cantidad : 0,
        };
      })
      .filter(item => item.articulo);

    const articulosSeleccionados = [...manufacturadosSeleccionados, ...insumosSel];

    const precioOriginalTotal = articulosSeleccionados.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );
    const costoTotalCompra = articulosSeleccionados.reduce((sum, item) => sum + item.costoTotal, 0);

    let precioFinalPromocion = precioOriginalTotal;
    let descuentoAplicado = 0;
    let margenGanancia = 0;

    const precioPromo = Number(precioPromocional || 0);
    if (precioPromo && precioPromo > 0) {
      if (tipoPromocion === 'PRECIO_FIJO') {
        precioFinalPromocion = precioPromo;
        descuentoAplicado = precioOriginalTotal - precioPromo;
      } else if (tipoPromocion === 'DESCUENTO') {
        descuentoAplicado = (precioOriginalTotal * precioPromo) / 100;
        precioFinalPromocion = precioOriginalTotal - descuentoAplicado;
      }
    }

    margenGanancia = precioFinalPromocion - costoTotalCompra;
    const porcentajeMargen = costoTotalCompra > 0 ? (margenGanancia / costoTotalCompra) * 100 : 0;

    return {
      articulosSeleccionados,
      cantidadTotal: articulosSeleccionados.reduce((sum, item) => sum + item.cantidad, 0),
      precioOriginalTotal,
      costoTotalCompra,
      precioFinalPromocion,
      descuentoAplicado,
      margenGanancia,
      porcentajeMargen,
      esRentable: margenGanancia > 0,
    };
  }, [detalles, articulosDisponibles, tipoPromocion, precioPromocional]);

  const getSucursalDisplayText = () => {
    if (selectedSucursales.length === 0) {
      return { text: 'Sin sucursales', icon: faExclamationTriangle, color: 'text-red-400' };
    }
    if (selectedSucursales.length === sucursales.length) {
      return {
        text: `Todas las sucursales (${sucursales.length})`,
        icon: faGlobe,
        color: 'text-accent-cyan',
      };
    }
    if (selectedSucursales.length === 1) {
      const sucursal = sucursales.find((s) => s.id === selectedSucursales[0]);
      return { text: sucursal?.nombre || 'Una sucursal', icon: faStore, color: 'text-accent-cyan' };
    }
    return {
      text: `${selectedSucursales.length} sucursales`,
      icon: faStore,
      color: 'text-accent-cyan',
    };
  };

  const sucursalInfo = getSucursalDisplayText();

  return (
    <div className="sticky top-4 w-80 rounded-xl border border-border-dark-subtle bg-dark-surface shadow-xl">
      {/* Header */}
      <div className="border-b border-border-dark-subtle p-4">
        <h3 className="flex items-center text-lg font-semibold text-text-dark-primary">
          <FontAwesomeIcon icon={faTag} className="mr-2 text-accent-cyan" />
          Resumen de Promoción
        </h3>
        <p className="mt-1 text-sm text-text-dark-secondary">{denominacion || 'Nueva promoción'}</p>
      </div>

      {/* Content */}
      <div className="space-y-4 p-4">
        {/* Período */}
        {(fechaDesde || fechaHasta) && (
          <div className="rounded-lg bg-dark-primary/50 p-3">
            <h4 className="mb-2 text-sm font-medium text-text-dark-primary">📅 Período</h4>
            <div className="text-xs text-text-dark-secondary">
              {fechaDesde && <div>Desde: {formatearSoloFecha(fechaDesde)}</div>}
              {fechaHasta && <div>Hasta: {formatearSoloFecha(fechaHasta)}</div>}
            </div>
          </div>
        )}

        {/* Sucursales */}
        <div className="rounded-lg bg-dark-primary/50 p-3">
          <h4 className="mb-2 text-sm font-medium text-text-dark-primary">
            <FontAwesomeIcon icon={sucursalInfo.icon} className={`mr-2 ${sucursalInfo.color}`} />
            Aplicable en
          </h4>
          <p className={`text-sm ${sucursalInfo.color}`}>{sucursalInfo.text}</p>
        </div>

        {/* Artículos incluidos */}
        <div className="rounded-lg bg-dark-primary/50 p-3">
          <h4 className="mb-2 text-sm font-medium text-text-dark-primary">
            <FontAwesomeIcon icon={faShoppingCart} className="mr-2 text-accent-cyan" />
            Items ({calculoPromocion.cantidadTotal})
          </h4>
          {calculoPromocion.articulosSeleccionados.length > 0 ? (
            <div className="max-h-32 space-y-2 overflow-y-auto">
              {calculoPromocion.articulosSeleccionados.map((item, index) => (
                <div key={index} className="flex justify-between text-xs">
                  <span className="truncate text-text-dark-secondary">
                    {item.cantidad}x {item.articulo?.denominacion}{' '}
                    <span className="uppercase text-[10px] text-accent-cyan/70">{item.tipo === 'INSUMO' ? 'INS' : 'MAN'}</span>
                  </span>
                  <span className="ml-2 text-text-dark-primary">
                    {formatearPrecio(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-dark-secondary">Sin artículos seleccionados</p>
          )}
        </div>

        {/* Calculadora de precios */}
        <div className="rounded-lg border border-accent-cyan/20 bg-gradient-to-br from-accent-cyan/10 to-accent-cyan/5 p-3">
          <h4 className="mb-3 text-sm font-medium text-text-dark-primary">
            <FontAwesomeIcon icon={faCalculator} className="mr-2 text-accent-cyan" />
            Calculadora de Promoción
          </h4>

          <div className="space-y-2 text-xs">
            {/* Precio original */}
            <div className="flex justify-between">
              <span className="text-text-dark-secondary">Precio por separado:</span>
              <span className="font-medium text-text-dark-primary">
                {formatearPrecio(calculoPromocion.precioOriginalTotal)}
              </span>
            </div>

            <div className="rounded bg-dark-primary/30 p-2">
              <p className="text-xs text-text-dark-secondary">
                💡 Este es el precio total si compras los productos por separado
              </p>
            </div>

            {/* Costo de compra */}
            <div className="flex justify-between">
              <span className="text-text-dark-secondary">Costo total compra:</span>
              <span className="font-medium text-text-dark-primary">
                {formatearPrecio(calculoPromocion.costoTotalCompra)}
              </span>
            </div>

            <hr className="border-border-dark-subtle" />

            {/* Configuración de promoción */}
            {Number(precioPromocional || 0) > 0 ? (
              <>
                <div className="flex justify-between">
                  <span className="text-text-dark-secondary">
                    {tipoPromocion === 'PRECIO_FIJO' ? 'Precio fijo:' : 'Descuento:'}
                  </span>
                  <span className="font-medium text-accent-cyan">
                    {tipoPromocion === 'PRECIO_FIJO'
                      ? formatearPrecio(Number(precioPromocional || 0))
                      : `${Number(precioPromocional || 0)}%`}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-text-dark-secondary">Descuento aplicado:</span>
                  <span className="font-medium text-red-400">
                    -{formatearPrecio(calculoPromocion.descuentoAplicado)}
                  </span>
                </div>

                <hr className="border-border-dark-subtle" />

                {/* Precio final */}
                <div className="flex justify-between">
                  <span className="font-medium text-text-dark-primary">
                    Precio final promoción:
                  </span>
                  <span className="text-sm font-bold text-accent-cyan">
                    {formatearPrecio(calculoPromocion.precioFinalPromocion)}
                  </span>
                </div>

                {/* Margen de ganancia */}
                <div className="flex justify-between">
                  <span className="text-text-dark-secondary">Margen ganancia:</span>
                  <span
                    className={`font-medium ${
                      calculoPromocion.esRentable ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {formatearPrecio(calculoPromocion.margenGanancia)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-text-dark-secondary">% Margen:</span>
                  <span
                    className={`font-medium ${
                      calculoPromocion.esRentable ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {Number(calculoPromocion.porcentajeMargen || 0).toFixed(1)}%
                  </span>
                </div>
              </>
            ) : (
              <div className="py-2 text-center">
                <FontAwesomeIcon icon={faInfoCircle} className="mr-1 text-accent-cyan" />
                <span className="text-text-dark-secondary">Configure precio promocional</span>
              </div>
            )}
          </div>
        </div>

        {/* Indicador de rentabilidad */}
        {Number(precioPromocional || 0) > 0 && (
          <div
            className={`rounded-lg p-3 ${
              calculoPromocion.esRentable
                ? 'border border-green-500/20 bg-green-500/10'
                : 'border border-red-500/20 bg-red-500/10'
            }`}
          >
            <div className="flex items-center">
              <FontAwesomeIcon
                icon={calculoPromocion.esRentable ? faCheckCircle : faExclamationTriangle}
                className={`mr-2 ${
                  calculoPromocion.esRentable ? 'text-green-400' : 'text-red-400'
                }`}
              />
              <span
                className={`text-sm font-medium ${
                  calculoPromocion.esRentable ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {calculoPromocion.esRentable ? 'Promoción rentable' : 'Promoción no rentable'}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-dark-secondary">
              {calculoPromocion.esRentable
                ? 'La promoción genera ganancia después de cubrir costos.'
                : 'La promoción no cubre los costos de producción.'}
            </p>
          </div>
        )}

        {/* Consejos */}
        <div className="rounded-lg bg-dark-primary/30 p-3">
          <div className="flex items-start">
            <FontAwesomeIcon icon={faInfoCircle} className="mr-2 mt-0.5 text-xs text-accent-cyan" />
            <div className="text-xs text-text-dark-secondary">
              <p>
                <strong>Consejos:</strong>
              </p>
              <ul className="mt-1 list-inside list-disc space-y-1">
                <li>Mantén un margen mínimo del 20%</li>
                <li>Considera costos adicionales (mano de obra, electricidad)</li>
                <li>Revisa la capacidad de producción</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
