import { useParams } from 'react-router-dom';
import { useEffect } from 'react';
import ArticuloManufacturadoService from '../../../API/Services/ArticuloManufacturadoService';
import InsumoService from '../../../API/Requests/InsumoRequests/InsumoService';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import { notify } from '../../Toast/ToastAlert';

export const PromocionAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();

  // Cargar datos para selectores
  useEffect(() => {
    const fetchSelectData = async () => {
      try {
        // Cargar datos básicos para los selectores
        await Promise.all([
          ArticuloManufacturadoService.getArticulos(), 
          InsumoService.getInsumos(),
          SucursalService.getSucursales()
        ]);
      } catch (err) {
        notify('Error al cargar datos para los selectores', 'error');
        console.error("Error fetching select data:", err);
      }
    };
    fetchSelectData();
  }, []);

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-text-dark-primary mb-4">
          {id ? 'Editar Promoción' : 'Nueva Promoción'}
        </h1>
        <p className="text-white mb-8">
          Complete los datos para {id ? 'actualizar la' : 'crear una nueva'} promoción.
        </p>
        
        {/* Aquí iría el formulario completo */}
        <div className="bg-dark-card rounded-xl shadow-lg p-6">
          <form onSubmit={(e) => e.preventDefault()}>
            {/* Implementar el resto del formulario según tus necesidades */}
            <div>Formulario en construcción...</div>
          </form>
        </div>
      </div>
    </div>
  );
};
