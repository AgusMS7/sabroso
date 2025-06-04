// Mock data para la vista de ranking cuando la API no funciona
import { RankedManufacturados } from '../Interfaces/Ranking/RankedManufacturados';

// Datos de muestra para poder visualizar la funcionalidad
export const mockRankingData: RankedManufacturados[] = [
  {
    id: '1',
    denominacion: 'Hamburguesa Completa',
    cantidadVendida: 150,
    costo: 600,
    precioVenta: 1200,
    costoTotal: 90000,
    utilidadTotal: 90000,
    ventaTotal: 180000
  },
  {
    id: '2',
    denominacion: 'Pizza Muzzarella',
    cantidadVendida: 120,
    costo: 450,
    precioVenta: 1000,
    costoTotal: 54000,
    utilidadTotal: 66000,
    ventaTotal: 120000
  },
  {
    id: '3',
    denominacion: 'Papas Fritas',
    cantidadVendida: 200,
    costo: 200,
    precioVenta: 500,
    costoTotal: 40000,
    utilidadTotal: 60000,
    ventaTotal: 100000
  },
  {
    id: '4',
    denominacion: 'Milanesa Napolitana',
    cantidadVendida: 85,
    costo: 700,
    precioVenta: 1300,
    costoTotal: 59500,
    utilidadTotal: 51000,
    ventaTotal: 110500
  },
  {
    id: '5',
    denominacion: 'Empanadas (docena)',
    cantidadVendida: 65,
    costo: 800,
    precioVenta: 1600,
    costoTotal: 52000,
    utilidadTotal: 52000,
    ventaTotal: 104000
  },
  {
    id: '6',
    denominacion: 'Lomito Completo',
    cantidadVendida: 70,
    costo: 900,
    precioVenta: 1800,
    costoTotal: 63000,
    utilidadTotal: 63000,
    ventaTotal: 126000
  },
  {
    id: '7',
    denominacion: 'Ensalada César',
    cantidadVendida: 40,
    costo: 300,
    precioVenta: 800,
    costoTotal: 12000,
    utilidadTotal: 20000,
    ventaTotal: 32000
  }
];
