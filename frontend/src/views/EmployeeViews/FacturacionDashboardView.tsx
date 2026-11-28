import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faMoneyBillWave, 
  faFileInvoiceDollar, 
  faChartLine, 
  faTrophy,
  faUsers,
  faCalendarAlt,
  faDownload,
  faFilter,
  faArrowUp,
  faArrowDown,
  faMinus,
  faSpinner
} from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';

import { facturaService } from '../../services/FacturaService';
import { 
  DashboardFacturacion, 
  EstadisticasFacturacion,
  FiltrosFecha,
  RankingProductoFacturado,
  TopCliente,
  MetricaPeriodo
} from '../../API/Types/factura.types';
import { Loader } from '../../components/Loader/Loader';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Button } from '../../components/Botones/Button';

// Registrar componentes de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface EstadoCarga {
  loading: boolean;
  error: string | null;
}

const FacturacionDashboardView: React.FC = () => {
  const { isAuthenticated, user } = useAuth0();
  const navigate = useNavigate();
  // facturaService ya está importado

  // Estados principales
  const [dashboardData, setDashboardData] = useState<DashboardFacturacion | null>(null);
  const [estadoCarga, setEstadoCarga] = useState<EstadoCarga>({
    loading: true,
    error: null
  });

  // Estados de filtros
  const [filtros, setFiltros] = useState<FiltrosFecha>({
    fechaDesde: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toISOString().split('T')[0],
    fechaHasta: new Date().toISOString().split('T')[0]
  });

  // Estados de vista
  const [vistaActiva, setVistaActiva] = useState<'resumen' | 'productos' | 'clientes' | 'tendencias'>('resumen');

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    cargarDashboard();
  }, [isAuthenticated]);

  const cargarDashboard = async () => {
    setEstadoCarga({ loading: true, error: null });
    
    try {
      const data = await facturaService.getDashboardFacturacion(filtros);
      setDashboardData(data);
    } catch (error: any) {
      setEstadoCarga({ 
        loading: false, 
        error: `Error al cargar el dashboard: ${error.message}` 
      });
      notify('Error al cargar el dashboard de facturación', 'error');
    } finally {
      setEstadoCarga(prev => ({ ...prev, loading: false }));
    }
  };

  const handleFiltroChange = (campo: keyof FiltrosFecha, valor: string) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
  };

  const aplicarFiltros = () => {
    if (filtros.fechaDesde && filtros.fechaHasta && filtros.fechaDesde > filtros.fechaHasta) {
      notify('La fecha de inicio no puede ser posterior a la fecha de fin', 'error');
      return;
    }
    cargarDashboard();
  };

  const exportarDatos = () => {
    if (!dashboardData) return;

    const datos = [
      ['Métrica', 'Valor'],
      ['Total Facturas', dashboardData.estadisticas.estadisticasBasicas.totalFacturas.toString()],
      ['Ingresos Totales', `$${dashboardData.estadisticas.estadisticasBasicas.ingresosTotales.toFixed(2)}`],
      ['Promedio por Factura', `$${dashboardData.estadisticas.estadisticasBasicas.promedioFactura.toFixed(2)}`],
      ['Factura Mínima', `$${dashboardData.estadisticas.estadisticasBasicas.facturaMinima.toFixed(2)}`],
      ['Factura Máxima', `$${dashboardData.estadisticas.estadisticasBasicas.facturaMaxima.toFixed(2)}`]
    ];

    facturaService.exportToCSV(
      datos, 
      `dashboard_facturacion_${filtros.fechaDesde}_${filtros.fechaHasta}.csv`,
      ['Métrica', 'Valor']
    );
  };

  const renderTarjetaMetrica = (
    titulo: string, 
    valor: string | number, 
    icono: any, 
    color: string,
    cambio?: number
  ) => (
    <div className={`bg-white p-6 rounded-xl shadow-lg border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{titulo}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {typeof valor === 'number' && titulo.includes('$') 
              ? facturaService.formatCurrency(valor)
              : valor
            }
          </p>
          {cambio !== undefined && (
            <div className={`flex items-center mt-2 ${facturaService.getColorPorcentaje(cambio)}`}>
              <FontAwesomeIcon 
                icon={cambio > 0 ? faArrowUp : cambio < 0 ? faArrowDown : faMinus} 
                className="mr-1 text-xs"
              />
              <span className="text-sm font-medium">
                {Math.abs(cambio).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full ${color.replace('border-l-', 'bg-').replace('-500', '-100')}`}>
          <FontAwesomeIcon icon={icono} className={`text-2xl ${color.replace('border-l-', 'text-')}`} />
        </div>
      </div>
    </div>
  );

  const renderGraficoLinea = () => {
    if (!dashboardData?.metricasDiarias) return null;

    const data = {
      labels: dashboardData.metricasDiarias.map(m => 
        facturaService.formatDate(m.periodo)
      ),
      datasets: [
        {
          label: 'Ingresos Diarios',
          data: dashboardData.metricasDiarias.map(m => m.ingresosTotales),
          borderColor: 'rgb(59, 130, 246)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          fill: true
        }
      ]
    };

    const options = {
      responsive: true,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: true,
          text: 'Evolución de Ingresos Diarios'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value: any) {
              return '$' + value.toLocaleString();
            }
          }
        }
      }
    };

    return <Line data={data} options={options} />;
  };

  const renderGraficoBarras = () => {
    if (!dashboardData?.estadisticas.facturacionPorFormaPago) return null;

    const data = {
      labels: dashboardData.estadisticas.facturacionPorFormaPago.map(f => f.formaPago),
      datasets: [
        {
          label: 'Total por Forma de Pago',
          data: dashboardData.estadisticas.facturacionPorFormaPago.map(f => f.total),
          backgroundColor: [
            'rgba(34, 197, 94, 0.7)',
            'rgba(59, 130, 246, 0.7)',
            'rgba(245, 158, 11, 0.7)',
            'rgba(239, 68, 68, 0.7)'
          ],
          borderColor: [
            'rgba(34, 197, 94, 1)',
            'rgba(59, 130, 246, 1)',
            'rgba(245, 158, 11, 1)',
            'rgba(239, 68, 68, 1)'
          ],
          borderWidth: 1
        }
      ]
    };

    const options = {
      responsive: true,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: true,
          text: 'Facturación por Forma de Pago'
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value: any) {
              return '$' + value.toLocaleString();
            }
          }
        }
      }
    };

    return <Bar data={data} options={options} />;
  };

  const renderTablaRankingProductos = () => {
    if (!dashboardData?.rankingProductos) return null;

    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
          <FontAwesomeIcon icon={faTrophy} className="mr-2 text-yellow-500" />
          Top Productos Facturados
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Posición</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Cantidad</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Ingresos</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Precio Promedio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dashboardData.rankingProductos.slice(0, 10).map((producto, index) => (
                <tr key={producto.productoId} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center">
                      <span className={`text-lg ${
                        index === 0 ? 'text-yellow-500' :
                        index === 1 ? 'text-gray-400' :
                        index === 2 ? 'text-orange-600' : 'text-gray-600'
                      }`}>
                        {index < 3 ? ['🥇', '🥈', '🥉'][index] : `${index + 1}°`}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {producto.nombreProducto}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {producto.cantidadFacturada.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-green-600">
                    {facturaService.formatCurrency(producto.ingresosTotales)}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {facturaService.formatCurrency(producto.precioPromedio)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderTablaTopClientes = () => {
    if (!dashboardData?.topClientes) return null;

    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
          <FontAwesomeIcon icon={faUsers} className="mr-2 text-blue-500" />
          Top Clientes
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Posición</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Facturas</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Total Facturado</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Promedio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dashboardData.topClientes.map((cliente, index) => (
                <tr key={cliente.clienteId} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="font-semibold text-gray-700">#{cliente.posicion}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium text-gray-900">
                        {cliente.nombre} {cliente.apellido}
                      </div>
                      <div className="text-xs text-gray-500">{cliente.email}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {cliente.cantidadFacturas}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-green-600">
                    {facturaService.formatCurrency(cliente.totalFacturado)}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {facturaService.formatCurrency(cliente.promedioFactura)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (estadoCarga.loading) {
    return <Loader texto="Cargando dashboard de facturación..." />;
  }

  if (estadoCarga.error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error al cargar el dashboard</h2>
          <p className="text-gray-600 mb-4">{estadoCarga.error}</p>
          <Button
            type="button"
            content="Reintentar"
            callback={cargarDashboard}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
          />
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return <div>No hay datos disponibles</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Dashboard de Facturación
              </h1>
              <p className="mt-2 text-gray-600">
                Análisis completo de la facturación y estadísticas de ventas
              </p>
            </div>
            <Button
              type="button"
              content={
                <>
                  <FontAwesomeIcon icon={faDownload} className="mr-2" />
                  Exportar Datos
                </>
              }
              callback={exportarDatos}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            />
          </div>

          {/* Filtros */}
          <div className="mt-6 bg-white p-4 rounded-lg shadow">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fecha Desde
                </label>
                <input
                  type="date"
                  value={filtros.fechaDesde || ''}
                  onChange={(e) => handleFiltroChange('fechaDesde', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fecha Hasta
                </label>
                <input
                  type="date"
                  value={filtros.fechaHasta || ''}
                  onChange={(e) => handleFiltroChange('fechaHasta', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <Button
                type="button"
                content={
                  <>
                    <FontAwesomeIcon icon={faFilter} className="mr-2" />
                    Aplicar Filtros
                  </>
                }
                callback={aplicarFiltros}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Métricas principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {renderTarjetaMetrica(
            'Total Facturas',
            dashboardData.estadisticas.estadisticasBasicas.totalFacturas,
            faFileInvoiceDollar,
            'border-l-blue-500'
          )}
          {renderTarjetaMetrica(
            'Ingresos Totales',
            dashboardData.estadisticas.estadisticasBasicas.ingresosTotales,
            faMoneyBillWave,
            'border-l-green-500'
          )}
          {renderTarjetaMetrica(
            'Promedio por Factura',
            dashboardData.estadisticas.estadisticasBasicas.promedioFactura,
            faChartLine,
            'border-l-yellow-500'
          )}
          {renderTarjetaMetrica(
            'Factura Máxima',
            dashboardData.estadisticas.estadisticasBasicas.facturaMaxima,
            faTrophy,
            'border-l-purple-500'
          )}
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            {renderGraficoLinea()}
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            {renderGraficoBarras()}
          </div>
        </div>

        {/* Tablas de ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderTablaRankingProductos()}
          {renderTablaTopClientes()}
        </div>

        {/* Información del período */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Período: {facturaService.formatDate(dashboardData.periodo.desde || '')} - {facturaService.formatDate(dashboardData.periodo.hasta || '')}
          </p>
        </div>
      </div>
      
      <ToastAlert />
    </div>
  );
};

export default FacturacionDashboardView; 