import { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth0 } from '@auth0/auth0-react';
import { ToastAlert, notify } from '../../components/Toast/ToastAlert';
import { Loader } from '../../components/Loader/Loader';
import {
  downloadExcelRankedProductos,
  getRankedProductos,
} from '../../API/Requests/ProductoRequests/ProductoRequests';
import { RankedManufacturados } from '../../Interfaces/Ranking/RankedManufacturados';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartData,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
} from 'chart.js';
import {
  generatePieChart,
  generatePolarChart,
  generateVerticalBarChart,
} from '../../Utils/ChartUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faChartBar, faDownload, faFaceSadCry, faSearch, faTrophy } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../components/Botones/Button';
import { parseDate } from '../../Utils/StringUtils';
import { Pie, PolarArea, Line } from 'react-chartjs-2';
import { useNavigate } from 'react-router-dom';
import { RankingTable } from '../../components/Ranking/RankingTable';
import { DateRangeSelector } from '../../components/Ranking/DateRangeSelector';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title
);

export const RankingView = () => {
  const navigate = useNavigate();
  const [rankedArticles, setRankedArticles] = useState<RankedManufacturados[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(new Date(new Date().setDate(new Date().getDate() - 30)));
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  const [lineChartData, setLineChartData] = useState<ChartData<'line'> | null>(null);
  const [pieChartData, setPieChartData] = useState<ChartData<'pie'> | null>(null);
  const [polarChartData, setPolarChartData] = useState<ChartData<'polarArea'> | null>(null);
  
  const { getAccessTokenSilently } = useAuth0();

  const handleDateChange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates;
    setStartDate(start);
    setEndDate(end);
  };

  const getRankedArticles = async () => {
    if (!startDate || !endDate) {
      notify('Por favor seleccione un rango de fechas válido', 'warning');
      return;
    }
    if (startDate > endDate) {
      notify('La fecha de inicio no puede ser posterior a la fecha de fin', 'warning');
      return;
    }
    
    setLoading(true);
    setRankedArticles(null);
    setPieChartData(null);
    setPolarChartData(null);
    setLineChartData(null);
    
    try {
      const fechaDesde = parseDate(startDate);
      const fechaHasta = parseDate(endDate);
      
      // SOLUCIÓN TEMPORAL: Intentar sin token primero, si falla, intentar con token
      let response;
      try {
        console.log('Intentando obtener ranking sin autenticación...');
        response = await getRankedProductos([fechaDesde, fechaHasta]);
      } catch (error) {
        console.log('Fallo sin token, intentando con token...');
        try {
          const token = await getAccessTokenSilently({
            authorizationParams: {
              // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
            },
            timeoutInSeconds: 10, // Agregar timeout
          });
          response = await getRankedProductos([fechaDesde, fechaHasta], token);
        } catch (authError: any) {
          console.log('Error con token, procediendo sin autenticación...');
          // Si Auth0 falla, continuar sin token
          response = await getRankedProductos([fechaDesde, fechaHasta]);
        }
      }

      if (!response || (Array.isArray(response) && response.length === 0)) {
        notify('No hay datos de ranking disponibles para el período seleccionado', 'info');
        setRankedArticles([]);
        return;
      }
      
      if (!Array.isArray(response)) {
        console.error('Respuesta inesperada del servidor:', response);
        const errorMessage = (response as any)?.message || 'Error: Formato de respuesta inesperado del servidor.';
        notify(errorMessage, 'error');
        setRankedArticles([]);
        if (typeof errorMessage === 'string' && errorMessage.includes("no existe la columna")){
            console.warn(`Error de BD detectado: ${errorMessage}. Revisa el backend.`)
        }
        return;
      }

      // CONVERSIÓN: Convertir respuesta del backend al formato esperado por el frontend
      const convertedData = response.map((item: any, index: number) => ({
        id: item.id,
        denominacion: item.denominacion,
        cantidadVendida: item.cantidadVendida || 0,
        costo: item.costo || 0,
        costoTotal: item.costoTotal || 0,  
        precioVenta: item.precioVenta || 0,
        utilidadTotal: item.utilidadTotal || 0,
        ventaTotal: item.ventaTotal || 0,
        totalCosto: item.costoTotal || 0, // Para compatibilidad con gráficos
        totalVentas: item.ventaTotal || 0, // Para compatibilidad con gráficos
        posicion: index + 1
      }));

      setRankedArticles(convertedData as RankedManufacturados[]);

      if (convertedData.length > 0) {
        const validData = convertedData as RankedManufacturados[];
        generatePieChart({
          chartData: validData,
          dataToGraph: ['cantidadVendida'],
          labelToGraph: 'Cantidad Vendida',
          charDataSeter: setPieChartData,
        });
        generatePolarChart({
          chartData: validData,
          dataToGraph: ['totalCosto'],
          labelToGraph: 'Total Costo',
          charDataSeter: setPolarChartData,
        });
        generateVerticalBarChart({
          chartData: validData,
          dataToGraph: ['totalVentas'], 
          labelToGraph: 'Total Ventas ($)',
          charDataSeter: setLineChartData,
        });
      }

    } catch (error: any) {
      console.error('Error al obtener el ranking:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Error al obtener el ranking';
      notify(errorMessage, 'error');
      setRankedArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const getExcel = async () => {
    if (!rankedArticles || rankedArticles.length === 0) {
      notify('No hay datos para exportar. Por favor, consulte un ranking primero.', 'warning');
      return;
    }
    if (!startDate || !endDate) {
        notify('Fechas no seleccionadas para el nombre del archivo.', 'warning');
        return;
    }
    setLoading(true);
    try {
      const fechaDesde = parseDate(startDate);
      const fechaHasta = parseDate(endDate);
      
      // SOLUCIÓN: Intentar descargar sin token primero
      try {
        console.log('Intentando descargar Excel sin autenticación...');
        await downloadExcelRankedProductos([fechaDesde, fechaHasta]);
      } catch (error) {
        console.log('Fallo sin token, intentando con token...');
        try {
          const accessToken = await getAccessTokenSilently();
          await downloadExcelRankedProductos([fechaDesde, fechaHasta], accessToken);
        } catch (authError) {
          console.log('Error con token, procediendo sin autenticación...');
          await downloadExcelRankedProductos([fechaDesde, fechaHasta]);
        }
      }
      
      notify('Excel descargado correctamente', 'success');
    } catch (error) {
      console.error('Error al descargar Excel:', error);
      notify('Error al descargar el archivo Excel', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getRankedArticles();
  }, []);

  return (
    <div className="bg-dark-primary min-h-screen py-8 px-4 md:px-6 lg:px-8 font-body text-text-dark-primary">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-start">
          <Button 
            type="button"
            callback={() => navigate('/employee')} 
            content={<><FontAwesomeIcon icon={faArrowLeft} className="mr-2" /> Volver al Dashboard</>}
            className="bg-dark-surface hover:bg-dark-hover text-text-dark-secondary font-medium py-2 px-4 rounded-lg shadow-sm hover:shadow-card-dark transition-all"
          />
        </div>

        <header className="mb-8 p-6 bg-dark-surface shadow-card-dark rounded-xl">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
            <h1 className="text-3xl md:text-4xl font-display text-accent-cyan flex items-center">
              <FontAwesomeIcon icon={faTrophy} className="mr-3" />
              Ranking de Productos - El Buen Sabroso
            </h1>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <DateRangeSelector
                startDate={startDate}
                endDate={endDate}
                onChange={handleDateChange}
                loading={loading}
              />
            </div>
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 pt-2 md:pt-0 items-stretch md:items-end h-full">
                <Button 
                    type="button"
                    content={<><FontAwesomeIcon icon={faSearch} className="mr-2" /> Consultar</>}
                    callback={getRankedArticles}
                    className="w-full sm:w-auto md:w-full bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out"
                    disabled={loading}
                />
                <Button 
                    type="button"
                    content={<><FontAwesomeIcon icon={faDownload} className="mr-2" /> Descargar Excel</>}
                    callback={getExcel}
                    className="w-full sm:w-auto md:w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out"
                    disabled={loading || !rankedArticles || rankedArticles.length === 0}
                />
            </div>
          </div>
        </header>

        {loading && <Loader texto="Analizando datos de ventas... Esto puede tardar unos momentos."/>}

        {!loading && rankedArticles === null && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
            <FontAwesomeIcon icon={faChartBar} className="text-5xl text-text-dark-secondary mb-4" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-2">Consultar Ranking</h2>
            <p className="text-text-dark-secondary">Seleccione un rango de fechas y presione "Consultar" para ver las estadísticas.</p>
          </div>
        )}

        {!loading && rankedArticles && rankedArticles.length === 0 && (
          <div className="bg-dark-surface rounded-xl shadow-card-dark p-8 text-center">
            <FontAwesomeIcon icon={faFaceSadCry} className="text-5xl text-accent-magenta mb-4" />
            <h2 className="text-2xl font-display text-text-dark-primary mb-2">Sin Datos de Ranking</h2>
            <p className="text-text-dark-secondary">No se encontraron productos vendidos en el período seleccionado.</p>
          </div>
        )}

        {!loading && rankedArticles && rankedArticles.length > 0 && (
          <>
            {/* Tabla de Ranking */}
            <div className="mt-8">
              <RankingTable rankedArticles={rankedArticles} showSummary={true} />
            </div>

            {/* Gráficos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
              {pieChartData && (
                <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
                  <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Productos por Cantidad Vendida</h2>
                  <div className="h-72 md:h-96 mx-auto max-w-md">
                      <Pie data={pieChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#e0e0e0'}}}}}/>
                  </div>
                </div>
              )}
              {polarChartData && (
                <div className="bg-dark-surface shadow-card-dark rounded-xl p-6">
                  <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Productos por Costo Total</h2>
                  <div className="h-72 md:h-96 mx-auto max-w-md">
                      <PolarArea data={polarChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#e0e0e0'}}}, scales: { r: { ticks: { color: '#e0e0e0', backdropColor: 'transparent' }, grid: { color: 'rgba(128, 128, 128, 0.2)' } }} }}/>
                  </div>
                </div>
              )}
              {lineChartData && (
                <div className="lg:col-span-2 bg-dark-surface shadow-card-dark rounded-xl p-6">
                  <h2 className="text-xl font-display text-accent-cyan mb-4 text-center">Productos por Total de Ventas ($)</h2>
                  <div className="h-80 md:h-96">
                      <Line data={lineChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#e0e0e0'}}}, scales: { y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(128, 128, 128, 0.2)'}}, x: { ticks: { color: '#e0e0e0'}, grid: { color: 'rgba(128,128,128,0.2)'}}} }} />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <ToastAlert />
    </div>
  );
};
