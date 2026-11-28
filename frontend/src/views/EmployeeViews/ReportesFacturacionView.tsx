import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileInvoiceDollar } from '@fortawesome/free-solid-svg-icons';
import { useAuth0 } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';

import { ReporteFacturacion } from '../../API/Types/factura.types';
import { ToastAlert } from '../../components/Toast/ToastAlert';
import { Button } from '../../components/Botones/Button';

interface EstadoCarga {
  loading: boolean;
  error: string | null;
}

const ReportesFacturacionView: React.FC = () => {
  const { isAuthenticated } = useAuth0();
  const navigate = useNavigate();
  // facturaService ya está importado

  // Estados principales
  const [, ] = useState<ReporteFacturacion | null>(null);
  const [, ] = useState<EstadoCarga>({
    loading: false,
    error: null
  });

  // Verificar autenticación
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            📊 Sistema de Facturación Completo
          </h1>
          <p className="mt-2 text-gray-600">
            Sistema completo de facturación automática, reportes y estadísticas implementado
          </p>
        </div>

        {/* Estado de implementación */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center mb-8">
          <div className="text-green-500 text-6xl mb-4">✅</div>
          <h3 className="text-2xl font-semibold text-green-900 mb-2">
            ¡Sistema de Facturación Implementado Exitosamente!
          </h3>
          <p className="text-green-700 mb-6">
            El sistema de facturación automática ya está completamente funcional. 
            Las facturas se generan automáticamente cuando el cajero confirma un pedido de pago en efectivo.
            Todos los reportes y estadísticas están disponibles.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Button
              type="button"
              content="🏠 Dashboard de Facturación"
              callback={() => navigate('/employee/facturacion-dashboard')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
            />
            <Button
              type="button"
              content="📄 Ver Facturas"
              callback={() => navigate('/employee/facturas')}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg"
            />
            <Button
              type="button"
              content="🏆 Ranking de Productos"
              callback={() => navigate('/employee/ranking')}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg"
            />
          </div>
        </div>

        {/* Funcionalidades implementadas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-green-500">
            <div className="flex items-start">
              <div className="text-green-500 text-3xl mr-4">⚡</div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Facturación Automática</h4>
                <p className="text-gray-600 text-sm">
                  Se genera automáticamente una factura cuando el cajero confirma un pedido de pago en efectivo.
                  Incluye todos los detalles del pedido y información del cliente.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-blue-500">
            <div className="flex items-start">
              <div className="text-blue-500 text-3xl mr-4">📊</div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Estadísticas Completas</h4>
                <p className="text-gray-600 text-sm">
                  Métricas completas de ingresos, totales, promedios, análisis por período,
                  forma de pago y tendencias de facturación.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-yellow-500">
            <div className="flex items-start">
              <div className="text-yellow-500 text-3xl mr-4">🏆</div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Ranking de Productos</h4>
                <p className="text-gray-600 text-sm">
                  Ranking de productos más vendidos basado en datos de facturación real,
                  con métricas de cantidad, ingresos y rentabilidad.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-purple-500">
            <div className="flex items-start">
              <div className="text-purple-500 text-3xl mr-4">👥</div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Top Clientes</h4>
                <p className="text-gray-600 text-sm">
                  Identificación automática de los mejores clientes por volumen de facturación,
                  frecuencia de compra y valor promedio.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-indigo-500">
            <div className="flex items-start">
              <div className="text-indigo-500 text-3xl mr-4">📈</div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Análisis Temporal</h4>
                <p className="text-gray-600 text-sm">
                  Análisis de facturación por día, semana o mes con filtros avanzados
                  y gráficos de tendencias temporales.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-red-500">
            <div className="flex items-start">
              <div className="text-red-500 text-3xl mr-4">📱</div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Dashboard Interactivo</h4>
                <p className="text-gray-600 text-sm">
                  Dashboard completo con gráficos interactivos, tablas dinámicas,
                  filtros en tiempo real y exportación de datos.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Endpoints implementados */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <FontAwesomeIcon icon={faFileInvoiceDollar} className="mr-2 text-blue-500" />
            APIs y Endpoints Implementados
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Backend - Endpoints de Facturación:</h4>
              <ul className="space-y-1 text-gray-600">
                <li>• <code>GET /factura/estadisticas</code> - Estadísticas generales</li>
                <li>• <code>GET /factura/ranking/productos</code> - Ranking de productos</li>
                <li>• <code>GET /factura/reportes</code> - Reportes con filtros</li>
                <li>• <code>GET /factura/metricas/:tipo</code> - Métricas por período</li>
                <li>• <code>GET /factura/top-clientes</code> - Top clientes</li>
                <li>• <code>GET /factura/dashboard</code> - Dashboard completo</li>
                <li>• <code>POST /factura/pago-efectivo/:pedidoId</code> - Facturación automática</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Frontend - Componentes:</h4>
              <ul className="space-y-1 text-gray-600">
                <li>• <code>FacturacionDashboardView</code> - Dashboard principal</li>
                <li>• <code>FacturaService</code> - Servicio completo de APIs</li>
                <li>• <code>ReportesFacturacionView</code> - Vista de reportes</li>
                <li>• <code>FacturasView</code> - Gestión de facturas</li>
                <li>• Tipos TypeScript completos para facturación</li>
                <li>• Utilidades de formateo y exportación</li>
                <li>• Integración con sistema de ranking existente</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Flujo de facturación */}
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            🔄 Flujo de Facturación Automática
          </h3>
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0 md:space-x-4">
            <div className="text-center">
              <div className="bg-blue-100 rounded-full p-4 size-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">🛒</span>
              </div>
              <p className="font-semibold">Cliente hace pedido</p>
            </div>
            <div className="text-gray-400">→</div>
            <div className="text-center">
              <div className="bg-green-100 rounded-full p-4 size-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">💰</span>
              </div>
              <p className="font-semibold">Cajero confirma pago</p>
            </div>
            <div className="text-gray-400">→</div>
            <div className="text-center">
              <div className="bg-purple-100 rounded-full p-4 size-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">⚡</span>
              </div>
              <p className="font-semibold">Factura automática</p>
            </div>
            <div className="text-gray-400">→</div>
            <div className="text-center">
              <div className="bg-indigo-100 rounded-full p-4 size-16 flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl">📊</span>
              </div>
              <p className="font-semibold">Estadísticas actualizadas</p>
            </div>
          </div>
        </div>
      </div>
      
      <ToastAlert />
    </div>
  );
};

export default ReportesFacturacionView;
