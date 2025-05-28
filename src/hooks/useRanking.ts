import { useState, useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { AxiosError } from 'axios';
import { RankedManufacturados } from '../Interfaces/Ranking/RankedManufacturados';
import { getRankedProductos, downloadExcelRankedProductos } from '../API/Requests/ProductoRequests/ProductoRequests';
import { parseDate } from '../Utils/StringUtils';
import { notify } from '../components/Toast/ToastAlert';

interface UseRankingState {
  rankedArticles: RankedManufacturados[] | null;
  loading: boolean;
  error: string | null;
}

interface UseRankingReturn extends UseRankingState {
  fetchRanking: (startDate: Date, endDate: Date) => Promise<void>;
  downloadExcel: (startDate: Date, endDate: Date) => Promise<void>;
  clearData: () => void;
}

export const useRanking = (): UseRankingReturn => {
  const [state, setState] = useState<UseRankingState>({
    rankedArticles: null,
    loading: false,
    error: null,
  });

  const { getAccessTokenSilently } = useAuth0();

  const fetchRanking = useCallback(async (startDate: Date, endDate: Date) => {
    if (!startDate || !endDate) {
      notify('Por favor seleccione un rango de fechas válido', 'warning');
      return;
    }
    
    if (startDate > endDate) {
      notify('La fecha de inicio no puede ser posterior a la fecha de fin', 'warning');
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const fechaDesde = parseDate(startDate);
      const fechaHasta = parseDate(endDate);
      
      const token = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente
        },
        timeoutInSeconds: 10,
      });

      const response = await getRankedProductos([fechaDesde, fechaHasta], token);

      if (!response || (Array.isArray(response) && response.length === 0)) {
        notify('No hay datos de ranking disponibles para el período seleccionado', 'info');
        setState(prev => ({ ...prev, rankedArticles: [], loading: false }));
        return;
      }

      if (!Array.isArray(response)) {
        console.error('Respuesta inesperada del servidor:', response);
        const errorMessage = (response as any)?.message || 'Error: Formato de respuesta inesperado del servidor.';
        notify(errorMessage, 'error');
        setState(prev => ({ ...prev, rankedArticles: [], loading: false, error: errorMessage }));
        return;
      }

      setState(prev => ({ 
        ...prev, 
        rankedArticles: response as RankedManufacturados[], 
        loading: false,
        error: null 
      }));

    } catch (error: any) {
      let errorMessage = 'Error desconocido al obtener el ranking';
      
      if (error.message === 'Timeout') {
        errorMessage = 'La solicitud de autenticación tardó demasiado. Inténtalo de nuevo.';
      } else if (error instanceof AxiosError) {
        errorMessage = (error.response?.data as any)?.message || error.message || errorMessage;
      }

      console.error('Error al obtener el ranking:', error);
      notify(errorMessage, 'error');
      setState(prev => ({ 
        ...prev, 
        rankedArticles: [], 
        loading: false, 
        error: errorMessage 
      }));
    }
  }, [getAccessTokenSilently]);

  const downloadExcel = useCallback(async (startDate: Date, endDate: Date) => {
    if (!state.rankedArticles || state.rankedArticles.length === 0) {
      notify('No hay datos para exportar. Por favor, consulte un ranking primero.', 'warning');
      return;
    }

    if (!startDate || !endDate) {
      notify('Fechas no seleccionadas para el nombre del archivo.', 'warning');
      return;
    }

    setState(prev => ({ ...prev, loading: true }));

    try {
      const fechaDesde = parseDate(startDate);
      const fechaHasta = parseDate(endDate);
      const accessToken = await getAccessTokenSilently();
      
      await downloadExcelRankedProductos([fechaDesde, fechaHasta], accessToken);
      notify('Excel descargado correctamente', 'success');
    } catch (error) {
      console.error('Error al descargar Excel:', error);
      notify('Error al descargar el archivo Excel', 'error');
    } finally {
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [state.rankedArticles, getAccessTokenSilently]);

  const clearData = useCallback(() => {
    setState({
      rankedArticles: null,
      loading: false,
      error: null,
    });
  }, []);

  return {
    ...state,
    fetchRanking,
    downloadExcel,
    clearData,
  };
};
