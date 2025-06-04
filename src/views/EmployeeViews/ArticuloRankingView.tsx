import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { ArticulosManufacturadosService } from '../../API/Requests/ProductoRequests/ArticulosManufacturadosService';
import { RankingItem, LoadingState } from '../../Interfaces/ABM/ArticuloManufacturadoInterfaces';

interface DateFilters {
  desde: string;
  hasta: string;
}

const ArticuloRankingView: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth0();

  // Estados principales
  const [rankingData, setRankingData] = useState<RankingItem[]>([]);
  const [loadingState, setLoadingState] = useState<LoadingState>({
    loading: false,
    error: null,
    success: false
  });

  const [filters, setFilters] = useState<DateFilters>({
    desde: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0], // 30 días atrás
    hasta: new Date().toISOString().split('T')[0] // Hoy
  });

  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    loadRanking();
  }, [isAuthenticated]);

  const loadRanking = async () => {
    setLoadingState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const data = await ArticulosManufacturadosService.getRanking({
        desde: filters.desde,
        hasta: filters.hasta
      });
      
      setRankingData(data);
      setLoadingState({
        loading: false,
        error: null,
        success: true
      });
    } catch (error) {
      setLoadingState({
        loading: false,
        error: 'Error al cargar el ranking de artículos',
        success: false
      });
      console.error('Error al cargar ranking:', error);
    }
  };

  const handleFilterChange = (field: keyof DateFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const applyFilters = () => {
    if (filters.desde > filters.hasta) {
      setLoadingState(prev => ({
        ...prev,
        error: 'La fecha "desde" no puede ser posterior a la fecha "hasta"'
      }));
      return;
    }
    
    loadRanking();
  };

  const resetFilters = () => {
    setFilters({
      desde: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
      hasta: new Date().toISOString().split('T')[0]
    });
  };

  const exportData = () => {
    if (rankingData.length === 0) return;

    const csvContent = [
      ['Posición', 'Artículo', 'Cantidad Vendida', 'Total Ingresos'],
      ...rankingData.map((item, index) => [
        (index + 1).toString(),
        item.denominacion,
        item.cantidadVendida.toString(),
        `$${item.totalIngresos.toFixed(2)}`
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `ranking_articulos_${filters.desde}_${filters.hasta}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-AR');
  };

  const getRankingIcon = (position: number) => {
    switch (position) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return `#${position}`;
    }
  };

  const getMaxValues = () => {
    if (rankingData.length === 0) return { maxCantidad: 0, maxIngresos: 0 };
    
    return {
      maxCantidad: Math.max(...rankingData.map(item => item.cantidadVendida)),
      maxIngresos: Math.max(...rankingData.map(item => item.totalIngresos))
    };
  };

  const { maxCantidad, maxIngresos } = getMaxValues();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Ranking de Artículos Manufacturados
              </h1>
              <p className="mt-2 text-gray-600">
                Análisis de los productos más vendidos y sus ingresos
              </p>
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={() => setViewMode('table')}
                className={`px-4 py-2 rounded-lg ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300'
                }`}
              >
                <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Tabla
              </button>
              
              <button
                onClick={() => setViewMode('chart')}
                className={`px-4 py-2 rounded-lg ${
                  viewMode === 'chart'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300'
                }`}
              >
                <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Gráfico
              </button>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white shadow rounded-lg mb-6 p-6">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor="desde" className="block text-sm font-medium text-gray-700 mb-1">
                Desde
              </label>
              <input
                type="date"
                id="desde"
                value={filters.desde}
                onChange={(e) => handleFilterChange('desde', e.target.value)}
                className="border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="hasta" className="block text-sm font-medium text-gray-700 mb-1">
                Hasta
              </label>
              <input
                type="date"
                id="hasta"
                value={filters.hasta}
                onChange={(e) => handleFilterChange('hasta', e.target.value)}
                className="border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex space-x-2">
              <button
                onClick={applyFilters}
                disabled={loadingState.loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {loadingState.loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Cargando...
                  </>
                ) : (
                  'Aplicar'
                )}
              </button>

              <button
                onClick={resetFilters}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Resetear
              </button>

              {rankingData.length > 0 && (
                <button
                  onClick={exportData}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Exportar CSV
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 text-sm text-gray-600">
            <p>
              Período: {formatDate(filters.desde)} - {formatDate(filters.hasta)}
              {rankingData.length > 0 && (
                <span className="ml-4">
                  Total de artículos: {rankingData.length}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Alertas */}
        {loadingState.error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {loadingState.error}
          </div>
        )}

        {/* Contenido principal */}
        {loadingState.loading ? (
          <div className="bg-white shadow rounded-lg p-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Cargando ranking...</p>
            </div>
          </div>
        ) : rankingData.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-8">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">Sin datos disponibles</h3>
              <p className="mt-1 text-sm text-gray-500">
                No hay ventas registradas en el período seleccionado.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-white shadow rounded-lg overflow-hidden">
            {viewMode === 'table' ? (
              /* Vista de tabla */
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Posición
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Artículo
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cantidad Vendida
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total Ingresos
                      </th>
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rankingData.map((item, index) => (
                      <tr key={item.id} className={index < 3 ? 'bg-yellow-50' : ''}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <span className="text-2xl mr-2">
                              {getRankingIcon(index + 1)}
                            </span>
                            <span className="text-sm font-medium text-gray-900">
                              {index + 1}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {item.urlImagen && (
                              <img
                                className="h-10 w-10 rounded-lg object-cover mr-3"
                                src={item.urlImagen}
                                alt={item.denominacion}
                                onError={(e) => {
                                  e.currentTarget.src = '/placeholder-image.png';
                                }}
                              />
                            )}
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {item.denominacion}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm font-semibold text-gray-900">
                            {item.cantidadVendida}
                          </div>
                          <div className="text-xs text-gray-500">
                            unidades
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm font-semibold text-green-600">
                            {formatCurrency(item.totalIngresos)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <button
                            onClick={() => navigate(`/empleado/articulos-manufacturados/${item.id}`)}
                            className="text-blue-600 hover:text-blue-900 text-sm font-medium"
                          >
                            Ver detalle
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Vista de gráfico */
              <div className="p-6">
                <div className="space-y-6">
                  {/* Gráfico de barras simple */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      Cantidad Vendida por Artículo
                    </h3>
                    <div className="space-y-3">
                      {rankingData.slice(0, 10).map((item, index) => (
                        <div key={item.id} className="flex items-center">
                          <div className="w-8 text-sm font-medium text-gray-600">
                            {getRankingIcon(index + 1)}
                          </div>
                          <div className="flex-1 ml-4">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-gray-700 truncate">
                                {item.denominacion}
                              </span>
                              <span className="text-sm text-gray-600">
                                {item.cantidadVendida}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{
                                  width: `${(item.cantidadVendida / maxCantidad) * 100}%`
                                }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Gráfico de ingresos */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      Ingresos por Artículo
                    </h3>
                    <div className="space-y-3">
                      {rankingData.slice(0, 10).map((item, index) => (
                        <div key={item.id} className="flex items-center">
                          <div className="w-8 text-sm font-medium text-gray-600">
                            {getRankingIcon(index + 1)}
                          </div>
                          <div className="flex-1 ml-4">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-gray-700 truncate">
                                {item.denominacion}
                              </span>
                              <span className="text-sm text-green-600 font-semibold">
                                {formatCurrency(item.totalIngresos)}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-green-600 h-2 rounded-full"
                                style={{
                                  width: `${(item.totalIngresos / maxIngresos) * 100}%`
                                }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Estadísticas resumen */}
        {rankingData.length > 0 && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Total Vendido
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {rankingData.reduce((sum, item) => sum + item.cantidadVendida, 0)} unidades
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Total Ingresos
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {formatCurrency(rankingData.reduce((sum, item) => sum + item.totalIngresos, 0))}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Promedio por Artículo
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {(rankingData.reduce((sum, item) => sum + item.cantidadVendida, 0) / rankingData.length).toFixed(1)} unidades
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Artículos Únicos
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {rankingData.length}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArticuloRankingView;
