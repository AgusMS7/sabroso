import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import SucursalService from '../../../API/Requests/SucursalRequests/SucursalService';
import {
  SucursalDto,
  CreateSucursalDto,
  UpdateSucursalDto,
  HorarioAtencionDto,
  DireccionDto
} from '../../../Interfaces/ABM/Sucursal';
import { AxiosError } from 'axios';
import { Button } from '../../Botones/Button';
import { ClipLoader, MoonLoader } from 'react-spinners';
import { ToastAlert, notify } from '../../Toast/ToastAlert';
import { DELAYED_REDIRECT_COMMON_TIME } from '../../../Utils/NavigationUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStore, faPlus, faTrash, faClock, faMapMarkedAlt, faBuilding } from '@fortawesome/free-solid-svg-icons';

interface SucursalFormData extends Omit<CreateSucursalDto, 'horariosAtencion'> {
  horariosAtencion: Array<Partial<HorarioAtencionDto> & { tempId?: string }>;
}

const initialHorario: Partial<HorarioAtencionDto> = {
  diaSemana: 'LUNES',
  horaApertura: '09:00',
  horaCierre: '17:00',
};

const initialDireccion: DireccionDto = {
  calle: '',
  numero: '',
  localidad: '',
  codigoPostal: ''
}

const initialFormData: SucursalFormData = {
  nombre: '',
  direccion: initialDireccion,
  telefono: '',
  emailContacto: '',
  esCasaMatriz: false,
  activa: true,
  horariosAtencion: [{ ...initialHorario, tempId: Date.now().toString() }]
};

const diasSemana: HorarioAtencionDto['diaSemana'][] = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];

export const SucursalAddOrUpdate = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<SucursalFormData>(initialFormData);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      setIsLoadingPage(true);
      const fetchSucursal = async () => {
        try {
          const data = await SucursalService.getSucursalById(id);
          setFormData({
            ...data,
            horariosAtencion: data.horariosAtencion.map(h => ({ ...h, tempId: h.id || Date.now().toString() + Math.random() })),
          });
        } catch (err) {
          handleApiError(err, 'Error al cargar datos de la sucursal.');
          setTimeout(() => navigate('/employee/ABM/Sucursales'), DELAYED_REDIRECT_COMMON_TIME);
        } finally {
          setIsLoadingPage(false);
        }
      };
      fetchSucursal();
    } else {
      setFormData(initialFormData);
    }
  }, [id, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };
  
  const handleDireccionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      direccion: { ...prev.direccion, [name]: value }
    }));
  };

  const handleHorarioChange = (index: number, field: keyof HorarioAtencionDto, value: string) => {
    setFormData(prev => {
      const newHorarios = [...prev.horariosAtencion];
      newHorarios[index] = { ...newHorarios[index], [field]: value };
      return { ...prev, horariosAtencion: newHorarios };
    });
  };

  const addHorario = () => {
    setFormData(prev => ({
      ...prev,
      horariosAtencion: [...prev.horariosAtencion, { ...initialHorario, tempId: Date.now().toString() }]
    }));
  };

  const removeHorario = (tempIdToRemove?: string) => {
    if (!tempIdToRemove) return;
    setFormData(prev => ({
      ...prev,
      horariosAtencion: prev.horariosAtencion.filter(h => h.tempId !== tempIdToRemove)
    }));
  };

  const handleApiError = (err: any, defaultMessage: string) => {
    const axiosError = err as AxiosError<any>; // Especificar 'any' para data
    let errorMsg = defaultMessage;
    if (axiosError.response && axiosError.response.data) {
        if (typeof axiosError.response.data.message === 'string') {
            errorMsg = axiosError.response.data.message;
        } else if (Array.isArray(axiosError.response.data.message)) {
            errorMsg = axiosError.response.data.message.join(', ');
        } else if (axiosError.response.data.error) {
           errorMsg = axiosError.response.data.error;
        }
    } else if (axiosError.message) {
        errorMsg = axiosError.message;
    }
    setError(errorMsg);
    notify(errorMsg, 'error');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const horariosParaEnviar = formData.horariosAtencion.map(({ tempId, ...h }) => h) as HorarioAtencionDto[];

    // Validación básica de horarios
    for (const horario of horariosParaEnviar) {
      if (!horario.diaSemana || !horario.horaApertura || !horario.horaCierre) {
        notify('Todos los campos de cada horario son requeridos.', 'warning');
        setIsSubmitting(false);
        return;
      }
      if (horario.horaApertura >= horario.horaCierre) {
        notify(`La hora de apertura debe ser menor que la hora de cierre para el día ${horario.diaSemana}.`, 'warning');
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const payload = {
        ...formData,
        horariosAtencion: horariosParaEnviar,
      };

      if (id) {
        await SucursalService.updateSucursal(id, payload as UpdateSucursalDto);
        notify('Sucursal actualizada correctamente', 'success');
      } else {
        await SucursalService.createSucursal(payload as CreateSucursalDto);
        notify('Sucursal creada correctamente', 'success');
      }
      setTimeout(() => navigate('/employee/ABM/Sucursales'), DELAYED_REDIRECT_COMMON_TIME);
    } catch (err) {
      handleApiError(err, 'Error al guardar la sucursal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingPage) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-primary">
        <MoonLoader size={60} color="#00E0FF" />
        <p className="ml-4 text-text-dark-primary text-lg">Cargando datos de la sucursal...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-primary py-8 sm:py-12 lg:py-16 min-h-screen font-body">
      <ToastAlert />
      <div className="mx-auto max-w-screen-lg px-4 md:px-8">
        <div className="bg-dark-surface shadow-card-dark rounded-xl p-6 md:p-8">
          <header className="mb-6 md:mb-8">
            <h2 className="text-center sm:text-left text-2xl lg:text-3xl font-display font-bold text-text-dark-primary flex items-center">
              <FontAwesomeIcon icon={faBuilding} className="mr-3 text-accent-cyan" />
              {id ? 'Editar Sucursal' : 'Nueva Sucursal'}
            </h2>
          </header>

          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 text-red-300 rounded-md">
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Datos Generales */}
            <section>
              <h3 className="text-xl font-semibold text-text-dark-primary mb-4 pb-2 border-b border-border-dark-subtle flex items-center">
                <FontAwesomeIcon icon={faStore} className="mr-2 text-accent-cyan"/> Datos Generales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                <div>
                  <label htmlFor="nombre" className="label-form-style">Nombre Sucursal</label>
                  <input type="text" name="nombre" id="nombre" value={formData.nombre} onChange={handleInputChange} className="input-form-style" required />
                </div>
                <div>
                  <label htmlFor="emailContacto" className="label-form-style">Email Contacto</label>
                  <input type="email" name="emailContacto" id="emailContacto" value={formData.emailContacto || ''} onChange={handleInputChange} className="input-form-style" />
                </div>
                <div>
                  <label htmlFor="telefono" className="label-form-style">Teléfono</label>
                  <input type="tel" name="telefono" id="telefono" value={formData.telefono || ''} onChange={handleInputChange} className="input-form-style" />
                </div>
                <div className="flex items-center gap-4 pt-2 md:pt-6">
                    <div className="flex items-center">
                        <input type="checkbox" name="esCasaMatriz" id="esCasaMatriz" checked={formData.esCasaMatriz} onChange={handleInputChange} className="checkbox-form-style" />
                        <label htmlFor="esCasaMatriz" className="ml-2 text-sm font-medium text-text-dark-secondary">Es Casa Matriz</label>
                    </div>
                    {id && (
                         <div className="flex items-center">
                            <input type="checkbox" name="activa" id="activa" checked={formData.activa} onChange={handleInputChange} className="checkbox-form-style" />
                            <label htmlFor="activa" className="ml-2 text-sm font-medium text-text-dark-secondary">Sucursal Activa</label>
                        </div>
                    )}
                </div>
              </div>
            </section>

            {/* Dirección */}
            <section>
              <h3 className="text-xl font-semibold text-text-dark-primary mb-4 pb-2 border-b border-border-dark-subtle flex items-center">
                <FontAwesomeIcon icon={faMapMarkedAlt} className="mr-2 text-accent-cyan"/> Dirección
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                <div>
                  <label htmlFor="calle" className="label-form-style">Calle</label>
                  <input type="text" name="calle" id="calle" value={formData.direccion.calle} onChange={handleDireccionChange} className="input-form-style" required />
                </div>
                <div>
                  <label htmlFor="numero" className="label-form-style">Número</label>
                  <input type="text" name="numero" id="numero" value={formData.direccion.numero} onChange={handleDireccionChange} className="input-form-style" required />
                </div>
                <div>
                  <label htmlFor="localidad" className="label-form-style">Localidad</label>
                  <input type="text" name="localidad" id="localidad" value={formData.direccion.localidad} onChange={handleDireccionChange} className="input-form-style" required />
                </div>
                <div>
                  <label htmlFor="codigoPostal" className="label-form-style">Código Postal</label>
                  <input type="text" name="codigoPostal" id="codigoPostal" value={formData.direccion.codigoPostal} onChange={handleDireccionChange} className="input-form-style" required />
                </div>
              </div>
            </section>

            {/* Horarios de Atención */}
            <section>
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-border-dark-subtle">
                <h3 className="text-xl font-semibold text-text-dark-primary flex items-center">
                  <FontAwesomeIcon icon={faClock} className="mr-2 text-accent-cyan"/> Horarios de Atención
                </h3>
                <Button type="button" content={<><FontAwesomeIcon icon={faPlus} className="mr-1"/>Añadir Horario</>} callback={addHorario} className="btn-secondary-outline text-sm py-1.5 px-3" />
              </div>
              {formData.horariosAtencion.length === 0 && <p className='text-text-dark-secondary text-sm'>No hay horarios definidos. Haga clic en "Añadir Horario".</p>}
              <div className="space-y-4">
                {formData.horariosAtencion.map((horario, index) => (
                  <div key={horario.tempId || index} className="grid grid-cols-1 md:grid-cols-4 gap-x-4 gap-y-3 items-center p-3 bg-dark-primary rounded-md border border-border-dark-subtle">
                    <div>
                      <label htmlFor={`diaSemana-${index}`} className="label-form-style text-xs">Día</label>
                      <select name={`diaSemana-${index}`} id={`diaSemana-${index}`} value={horario.diaSemana || ''} onChange={(e) => handleHorarioChange(index, 'diaSemana', e.target.value)} className="input-form-style text-sm">
                        {diasSemana.map(dia => <option key={dia} value={dia}>{dia}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`horaApertura-${index}`} className="label-form-style text-xs">Apertura</label>
                      <input type="time" name={`horaApertura-${index}`} id={`horaApertura-${index}`} value={horario.horaApertura || ''} onChange={(e) => handleHorarioChange(index, 'horaApertura', e.target.value)} className="input-form-style text-sm" />
                    </div>
                    <div>
                      <label htmlFor={`horaCierre-${index}`} className="label-form-style text-xs">Cierre</label>
                      <input type="time" name={`horaCierre-${index}`} id={`horaCierre-${index}`} value={horario.horaCierre || ''} onChange={(e) => handleHorarioChange(index, 'horaCierre', e.target.value)} className="input-form-style text-sm" />
                    </div>
                    <div className="flex justify-end items-center md:pt-5">
                      {formData.horariosAtencion.length > 0 && (
                        <Button type="button" content={<FontAwesomeIcon icon={faTrash} />} callback={() => removeHorario(horario.tempId)} className="btn-icon-danger text-sm" title="Eliminar Horario"/>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Botones de Acción */}
            <div className="flex flex-col sm:flex-row justify-end items-center gap-3 pt-6 border-t border-border-dark-subtle/50 mt-8">
              <Button
                type="button"
                content="Cancelar"
                callback={() => navigate('/employee/ABM/Sucursales')}
                className="btn-secondary w-full sm:w-auto"
              />
              <Button
                type="submit"
                content={isSubmitting ? <ClipLoader size={20} color="#121212" /> : (id ? 'Actualizar Sucursal' : 'Crear Sucursal')}
                disabled={isSubmitting || isLoadingPage}
                className="btn-primary w-full sm:w-auto"
              />
            </div>
          </form>
        </div>
      </div>
      <style jsx>{`
        .label-form-style {
          @apply block text-sm font-medium text-text-dark-secondary mb-1;
        }
        .input-form-style {
          @apply w-full rounded-lg border border-border-dark-subtle bg-dark-primary px-4 py-2.5 text-sm text-text-dark-primary placeholder:text-text-dark-secondary/60 outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-all;
        }
        .checkbox-form-style {
          @apply h-4 w-4 rounded border-gray-300 text-accent-cyan focus:ring-accent-cyan;
        }
        .btn-primary {
            @apply bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transition-all text-sm font-semibold flex items-center justify-center;
        }
        .btn-secondary {
            @apply bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 px-6 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all text-sm font-medium;
        }
        .btn-secondary-outline {
            @apply bg-transparent border border-accent-purple text-accent-purple hover:bg-accent-purple hover:text-dark-primary px-4 py-2 text-sm font-medium rounded-lg transition-all;
        }
        .btn-icon-danger {
            @apply text-accent-magenta hover:text-accent-magenta-hover p-1.5 rounded-md hover:bg-dark-primary/50 transition-colors;
        }
      `}</style>
    </div>
  );
}; 