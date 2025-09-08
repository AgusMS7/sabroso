import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTag, faExclamationCircle } from '@fortawesome/free-solid-svg-icons';
import { MoonLoader } from 'react-spinners';
import { PromocionProductoDto } from '../../Interfaces/ABM/Promocion';
import { ItemCarrito } from '../../Interfaces/ClientSide/CarritoItem';
import PromocionService from '../../API/Requests/PromocionRequests/PromocionService';
import { TarjetaPromocionCliente } from './TarjetaPromocionCliente';
import { ProductionCalculatorService } from '../../API/Services/ProductionCalculatorService';
import { apiService } from '../../API/Services/ApiService';
import { notify } from '../Toast/ToastAlert';
import { esPromocionVigente, calcularTiempoRestante } from '../../Utils/PromocionUtils';
import { useSucursal } from '../../context/SucursalProvider';

interface SeccionPromocionesProps {
  sucursalId?: string;
  onAgregarCarrito: (item: ItemCarrito) => void;
  className?: string;
  title?: string;
  limit?: number;
}

export const SeccionPromociones: React.FC<SeccionPromocionesProps> = ({
  sucursalId: propSucursalId,
  onAgregarCarrito,
  className = '',
  title = '🎉 ¡Ofertas Irresistibles!',
  limit,
}) => {
  const { sucursalActiva } = useSucursal();
  const [promociones, setPromociones] = useState<PromocionProductoDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Usar sucursal del hook o la prop
  const sucursalId = propSucursalId || sucursalActiva?.id;

  useEffect(() => {
    const cargarPromociones = async () => {
      // No cargar si no hay sucursal activa
      if (!sucursalId) {
        console.log('⏳ SeccionPromociones: No hay sucursal activa, esperando...');
        setIsLoading(false);
        setPromociones([]);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        let data: any[] = [];

        // Primero intentar con el endpoint de promociones como productos
        try {
          data = await PromocionService.getPromocionesComoProductos(sucursalId);
          console.log('📦 Promociones como productos cargadas:', data);
        } catch (productosError) {
          console.warn('⚠️ Endpoint /productos no disponible, usando promociones vigentes:', productosError);

          // Fallback: usar promociones vigentes
          const promocionesVigentes = await PromocionService.getPromocionesVigentes({ sucursalId });
          console.log('📦 Promociones vigentes cargadas:', promocionesVigentes);

          // Convertir al formato esperado
          data = promocionesVigentes.map(promo => ({
            ...promo,
            tipo: 'PROMOCION',
            precio: promo.precioPromocional || 0,
            precioOriginal: 0, // Se calculará después
            detalles: promo.detalles || []
          }));
        }

  // Adaptar datos y calcular vigencia real
  let promocionesAdaptadas = data
          .map((promo: any) => {
            // Si ya viene con estructura PromocionProductoDto, solo verificar vigencia
            if (promo.tipo === 'PROMOCION' && promo.precio !== undefined && promo.precioOriginal !== undefined) {
              console.log('📦 Promoción ya en formato correcto:', promo.denominacion);

              // Solo verificar vigencia
              const esVigente = esPromocionVigente(
                promo.vigencia?.fechaDesde || promo.fechaDesde,
                promo.vigencia?.fechaHasta || promo.fechaHasta,
                promo.vigencia?.horaDesde || promo.horaDesde,
                promo.vigencia?.horaHasta || promo.horaHasta
              );

              return {
                ...promo,
                activa: promo.activa && esVigente,
                stock: promo.stock || { disponible: true, cantidad: 999, articulosSinStock: [] },
                vigencia: promo.vigencia || {
                  fechaDesde: promo.fechaDesde,
                  fechaHasta: promo.fechaHasta,
                  horaDesde: promo.horaDesde,
                  horaHasta: promo.horaHasta,
                  vigente: esVigente,
                  enHorario: true,
                  diasRestantes: 0
                }
              };
            }
            // Calcular precio original basado en los productos incluidos
            const precioOriginalCalculado = (promo.detalles || []).reduce((total: number, detalle: any) => {
              // Manejar múltiples estructuras de datos del backend
              const producto = detalle.articuloManufacturado || detalle.articulo;
              const precioVenta = producto?.precioVenta || 0;
              const cantidad = detalle.cantidad || 1;

              // Validar que ambos valores son números válidos
              if (typeof precioVenta === 'number' && typeof cantidad === 'number' &&
                  !isNaN(precioVenta) && !isNaN(cantidad)) {
                return total + (precioVenta * cantidad);
              }

              console.warn('⚠️ Valores inválidos en detalle de promoción:', { precioVenta, cantidad, detalle });
              return total;
            }, 0);

            // Verificar vigencia actual
            const esVigente = esPromocionVigente(
              promo.fechaDesde,
              promo.fechaHasta,
              promo.horaDesde,
              promo.horaHasta
            );

            console.log('🔍 Verificando vigencia de promoción:', {
              denominacion: promo.denominacion,
              fechaDesde: promo.fechaDesde,
              fechaHasta: promo.fechaHasta,
              horaDesde: promo.horaDesde,
              horaHasta: promo.horaHasta,
              esVigente,
              activaOriginal: promo.activa
            });

            // Calcular tiempo restante
            const tiempoRestante = calcularTiempoRestante(promo.fechaHasta, promo.horaHasta);

            // Calcular descuento real según el tipo de promoción
            let precioFinal = 0;
            let porcentajeDescuento = 0;
            let ahorro = 0;

            if (promo.tipoPromocion === 'PRECIO_FIJO') {
              // Precio fijo: precioPromocional es el precio final
              const precioPromocional = Number(promo.precioPromocional) || 0;
              precioFinal = precioPromocional > 0 ? precioPromocional : precioOriginalCalculado;
              ahorro = Math.max(0, precioOriginalCalculado - precioFinal);
              porcentajeDescuento = precioOriginalCalculado > 0
                ? Math.round((ahorro / precioOriginalCalculado) * 100)
                : 0;
            } else if (promo.tipoPromocion === 'DESCUENTO') {
              // Descuento porcentual: precioPromocional es el porcentaje
              const descuentoPorcentaje = Number(promo.precioPromocional) || 0;
              porcentajeDescuento = Math.min(100, Math.max(0, descuentoPorcentaje));
              ahorro = precioOriginalCalculado * (porcentajeDescuento / 100);
              precioFinal = Math.max(0, precioOriginalCalculado - ahorro);
            } else {
              // Fallback: si no hay tipo definido, usar precio original
              precioFinal = precioOriginalCalculado;
              porcentajeDescuento = 0;
              ahorro = 0;
            }

            return {
              ...promo,
              precio: precioFinal,
              precioOriginal: precioOriginalCalculado,
              descuento: {
                porcentaje: porcentajeDescuento,
                mensaje: porcentajeDescuento > 0 ? `¡${porcentajeDescuento}% de descuento!` : '',
                ahorro: ahorro,
                precioOriginal: precioOriginalCalculado,
                precioPromocional: precioFinal,
              },
              stock: {
                disponible: promo.activa && esVigente && !tiempoRestante.haExpirado,
                cantidad: 999, // TODO: Implementar verificación de stock real si se necesita
                articulosSinStock: [],
              },
              vigencia: {
                fechaDesde: promo.fechaDesde,
                fechaHasta: promo.fechaHasta,
                horaDesde: promo.horaDesde,
                horaHasta: promo.horaHasta,
                vigente: esVigente,
                enHorario: esVigente,
                diasRestantes: Math.max(0, tiempoRestante.dias),
              },
              detalles: (promo.detalles || []).map((d: any) => ({
                articulo: d.articuloManufacturado?.denominacion || d.insumo?.denominacion || 'Producto',
                articuloId: d.articuloManufacturado?.id || d.articuloManufacturadoId || d.articuloId || '',
                insumoId: d.insumoId || d.articuloInsumoId || d.insumo?.id,
                cantidad: d.cantidad,
                precioUnitario: d.articuloManufacturado?.precioVenta || d.insumo?.precioCompra || 0,
                subtotal: (d.articuloManufacturado?.precioVenta || d.insumo?.precioCompra || 0) * d.cantidad,
              })),
            };
          })
          .filter((promo: any) => {
            console.log('🎯 Filtrando promoción:', {
              denominacion: promo.denominacion,
              activa: promo.activa,
              seIncluye: promo.activa
            });
            return promo.activa; // Solo mostrar promociones activas
          });

        // === Validación de stock / capacidad de producción ===
        try {
          const prodService = ProductionCalculatorService.getInstance();
          // Cargar insumos vendibles para evaluar stock directo
          let insumosVendibles: any[] = [];
          try {
            insumosVendibles = await apiService.get<any[]>('/articulos-insumo/vendibles');
          } catch (e) {
            console.warn('⚠️ No se pudieron obtener insumos vendibles para evaluar promociones:', e);
          }
          const insumoStockMap: Record<string, { stockActual: number }> = {};
          insumosVendibles.forEach(i => {
            if (i?.id) insumoStockMap[i.id] = { stockActual: Number(i.stockActual) || 0 };
          });
          // Recolectar IDs de articulos manufacturados involucrados
            const idsSet = new Set<string>();
            promocionesAdaptadas.forEach((p: any) => {
              (p.detalles || []).forEach((d: any) => {
                const manufacturadoId = d.articuloManufacturadoId || d.articuloId || d.articuloManufacturado?.id || d.articulo?.id;
                const insumoId = d.insumoId || d.articuloInsumoId; // compatibilidad
                const id = manufacturadoId || insumoId;
                if (id && typeof id === 'string') idsSet.add(id);
              });
            });
            const ids = Array.from(idsSet);
            if (ids.length > 0) {
              let capacidadBatch: any = null;
              try {
                capacidadBatch = await prodService.getBatchProductionCapacity(ids);
              } catch (e) {
                console.warn('⚠️ No se pudo obtener capacidad de producción batch para promociones:', e);
              }
              const capacityMap: Record<string, { maxProduccion: number; puedeSerFabricado: boolean }> = {};
              if (capacidadBatch && Array.isArray(capacidadBatch.productos)) {
                capacidadBatch.productos.forEach((c: any) => {
                  capacityMap[c.articuloManufacturadoId] = { maxProduccion: c.maxProduccion, puedeSerFabricado: c.puedeSerFabricado };
                });
              }
              // Evaluar cada promoción
              promocionesAdaptadas = promocionesAdaptadas.map((p: any) => {
                const detalles = p.detalles || [];
                let maxBundles: number | null = null;
                const sinStock: string[] = [];
                detalles.forEach((d: any) => {
                  const manufacturadoId = d.articuloManufacturadoId || d.articuloId || d.articuloManufacturado?.id || d.articulo?.id;
                  const insumoId = d.insumoId || d.articuloInsumoId;
                  const id = manufacturadoId || insumoId;
                  const qty = Number(d.cantidad) || 1;
                  if (!id) {
                    // Ignoramos componentes desconocidos (no los tratamos como limitantes duros)
                    return;
                  }
                  if (manufacturadoId && capacityMap[manufacturadoId]) {
                    const cap = capacityMap[manufacturadoId];
                    const producibles = cap.puedeSerFabricado && cap.maxProduccion > 0 ? Math.floor(cap.maxProduccion / qty) : 0;
                    if (producibles <= 0) sinStock.push(d.articulo || d.articuloManufacturado?.denominacion || manufacturadoId);
                    maxBundles = maxBundles === null ? producibles : Math.min(maxBundles, producibles);
                  } else if (insumoId && insumoStockMap[insumoId]) {
                    const stock = insumoStockMap[insumoId].stockActual;
                    const producibles = stock > 0 ? Math.floor(stock / qty) : 0;
                    if (producibles <= 0) sinStock.push(d.articulo || d.insumo?.denominacion || insumoId);
                    maxBundles = maxBundles === null ? producibles : Math.min(maxBundles, producibles);
                  } else {
                    // Si no conocemos capacidad ni stock del id, no forzamos 0; solo lo ignoramos.
                  }
                });
                if (maxBundles === null) maxBundles = 0;
                const disponible = p.stock?.disponible && maxBundles > 0; // requiere vigente + alguna capacidad conocida
                return {
                  ...p,
                  stock: {
                    ...(p.stock || {}),
                    disponible,
                    cantidad: maxBundles,
                    articulosSinStock: sinStock
                  }
                };
              });
            }
        } catch (evalErr) {
          console.warn('⚠️ Error evaluando stock de promociones:', evalErr);
        }

  // Filtrar: ocultar promociones sin stock/capacidad
  promocionesAdaptadas = promocionesAdaptadas.filter((p: any) => p?.stock?.disponible && (p.stock.cantidad ?? 0) > 0);

  console.log('🎯 Promociones adaptadas finales (con stock evaluado y filtradas):', promocionesAdaptadas);
        console.log('🔍 Primera promoción detallada:', promocionesAdaptadas[0]);
        setPromociones(promocionesAdaptadas);
      } catch (err) {
        console.error('Error al cargar promociones:', err);
        setError('Error al cargar las promociones');
      } finally {
        setIsLoading(false);
      }
    };

    cargarPromociones();
  }, [sucursalId, limit]);

  const handleAgregarCarrito = (promocion: PromocionProductoDto) => {
    try {
      const itemCarrito: ItemCarrito = {
        id: promocion.id,
        tipo: 'PROMOCION',
        denominacion: promocion.denominacion,
        precio: promocion.precio,
        cantidad: 1,
        imagen: promocion.urlImagen,
        idPromocion: promocion.id,
        promocion: promocion,
        esPromocion: true,
        descuentoInfo: promocion.descuento,
        detallesPromocion: promocion.detalles,
      };

      onAgregarCarrito(itemCarrito);
      notify(`¡Promoción "${promocion.denominacion}" agregada al carrito!`, 'success');
    } catch (error) {
      console.error('Error al agregar promoción al carrito:', error);
      notify('Error al agregar la promoción al carrito', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <MoonLoader color="#00d4ff" size={40} />
        <span className="ml-3 text-text-dark-secondary">Cargando promociones...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`rounded-lg border border-red-500/20 bg-red-500/10 p-6 text-center ${className}`}
      >
        <FontAwesomeIcon icon={faExclamationCircle} className="mb-2 text-2xl text-red-400" />
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  if (promociones.length === 0) {
    return null; // No mostrar nada si no hay promociones
  }

  return (
    <div className={className}>
      <div className="mb-6">
        <h2 className="flex items-center text-2xl font-bold text-text-dark-primary">
          <FontAwesomeIcon icon={faTag} className="mr-3 text-accent-cyan" />
          {title}
        </h2>
        <p className="mt-1 text-text-dark-secondary">
          🔥 Combos únicos con descuentos increíbles por tiempo limitado
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {promociones.map((promocion) => (
          <TarjetaPromocionCliente
            key={promocion.id}
            promocion={promocion}
            onAgregarCarrito={handleAgregarCarrito}
          />
        ))}
      </div>
    </div>
  );
};
