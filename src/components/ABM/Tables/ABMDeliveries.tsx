import React, { useState, useEffect } from 'react';
import { DeliveryDto, CreateDeliveryDto, UpdateDeliveryDto, EstadoDelivery } from '../../../Interfaces/Delivery';
import { DeliveryService } from '../../../API/Services/DeliveryService';
import usuarioService from '../../../API/Services/UsuarioService';
import { Usuario as UserDto } from '../../../Interfaces/ABM/Usuario';
import { useAuth0 } from '@auth0/auth0-react';
import { notify } from '../../Toast/ToastAlert';
import EbButton from '../../EbButton/EbButton';
import EbCard from '../../EbCard/EbCard';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faPlus, 
  faEdit, 
  faTrash, 
  faSync, 
  faMotorcycle,
  faUser,
  faPhone,
  faIdCard,
  faEnvelope,
  faCar,
  faCalendar,
  faFlag
} from '@fortawesome/free-solid-svg-icons';

const ABMDeliveries: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [usuarios, setUsuarios] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryDto | null>(null);
  const [formData, setFormData] = useState<CreateDeliveryDto>({
    nombre: '',
    apellido: '',
    telefono: '',
    dni: '',
    email: '',
    vehiculo: '',
    patente: '',
    fechaInicio: new Date().toISOString().split('T')[0],
    idUsuario: ''
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const [deliveriesData, usuariosData] = await Promise.all([
        DeliveryService.getAllDeliveries(token),
        usuarioService.getAllUsers(token)
      ]);
      setDeliveries(deliveriesData);
      setUsuarios(usuariosData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      notify('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setSelectedDelivery(null);
    setFormData({
      nombre: '',
      apellido: '',
      telefono: '',
      dni: '',
      email: '',
      vehiculo: '',
      patente: '',
      fechaInicio: new Date().toISOString().split('T')[0],
      idUsuario: ''
    });
    setShowModal(true);
  };

  const openEditModal = (delivery: DeliveryDto) => {
    setModalMode('edit');
    setSelectedDelivery(delivery);
    setFormData({
      nombre: delivery.nombre,
      apellido: delivery.apellido,
      telefono: delivery.telefono,
      dni: delivery.dni,
      email: delivery.email,
      vehiculo: delivery.vehiculo || '',
      patente: delivery.patente || '',
      fechaInicio: typeof delivery.fechaInicio === 'string' 
        ? delivery.fechaInicio.split('T')[0] 
        : new Date(delivery.fechaInicio).toISOString().split('T')[0],
      idUsuario: delivery.usuario.id
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedDelivery(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = await getAccessTokenSilently();
      
      if (modalMode === 'create') {
        await DeliveryService.createDelivery(formData, token);
        notify('Delivery creado exitosamente', 'success');
      } else if (selectedDelivery) {
        const updateData: UpdateDeliveryDto = { ...formData };
        await DeliveryService.updateDelivery(selectedDelivery.id, updateData, token);
        notify('Delivery actualizado exitosamente', 'success');
      }
      
      closeModal();
      await cargarDatos();
    } catch (error) {
      console.error('Error al guardar delivery:', error);
      notify('Error al guardar delivery', 'error');
    }
  };

  const handleDelete = async (delivery: DeliveryDto) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar el delivery ${delivery.nombre} ${delivery.apellido}?`)) {
      return;
    }

    try {
      const token = await getAccessTokenSilently();
      await DeliveryService.deleteDelivery(delivery.id, token);
      notify('Delivery eliminado exitosamente', 'success');
      await cargarDatos();
    } catch (error) {
      console.error('Error al eliminar delivery:', error);
      notify('Error al eliminar delivery', 'error');
    }
  };

  const formatearFecha = (fecha: string | Date) => {
    return new Date(fecha).toLocaleDateString('es-AR');
  };

  const getEstadoColor = (estado: EstadoDelivery) => {
    switch (estado) {
      case EstadoDelivery.DISPONIBLE:
        return 'bg-green-100 text-green-800';
      case EstadoDelivery.OCUPADO:
        return 'bg-yellow-100 text-yellow-800';
      case EstadoDelivery.INACTIVO:
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-3">
          <FontAwesomeIcon icon={faSync} className="h-6 w-6 animate-spin text-accent-cyan" />
          <span className="text-xl text-text-dark-primary">Cargando deliveries...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8 bg-dark-primary min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold text-text-dark-primary flex items-center">
            <FontAwesomeIcon icon={faMotorcycle} className="mr-3 text-accent-cyan" />
            Gestión de Deliveries
          </h1>
          <p className="text-lg text-text-dark-secondary mt-2">
            Administra los deliveries del sistema
          </p>
        </div>
        <div className="flex gap-3">
          <EbButton onClick={cargarDatos} btnType="ghost">
            <FontAwesomeIcon icon={faSync} className="mr-2" />
            Actualizar
          </EbButton>
          <EbButton onClick={openCreateModal} btnType="primary">
            <FontAwesomeIcon icon={faPlus} className="mr-2" />
            Nuevo Delivery
          </EbButton>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <EbCard
          titulo="Total Deliveries"
          descripcion="En el sistema"
          precio={deliveries.length.toString()}
          className="text-center"
        />
        <EbCard
          titulo="Disponibles"
          descripcion="Listos para trabajar"
          precio={deliveries.filter(d => d.estado === EstadoDelivery.DISPONIBLE).length.toString()}
          className="text-center"
        />
        <EbCard
          titulo="Ocupados"
          descripcion="Con pedidos asignados"
          precio={deliveries.filter(d => d.estado === EstadoDelivery.OCUPADO).length.toString()}
          className="text-center"
        />
        <EbCard
          titulo="Inactivos"
          descripcion="No disponibles"
          precio={deliveries.filter(d => d.estado === EstadoDelivery.INACTIVO).length.toString()}
          className="text-center"
        />
      </div>

      {/* Tabla de deliveries */}
      <div className="bg-dark-surface rounded-xl shadow-card-dark overflow-hidden">
        <div className="p-6 border-b border-border-dark-subtle">
          <h2 className="text-2xl font-display font-bold text-text-dark-primary">
            Lista de Deliveries
          </h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-dark-input">
              <tr>
                <th className="text-left p-4 text-text-dark-primary font-semibold">Delivery</th>
                <th className="text-left p-4 text-text-dark-primary font-semibold">Contacto</th>
                <th className="text-left p-4 text-text-dark-primary font-semibold">Vehículo</th>
                <th className="text-left p-4 text-text-dark-primary font-semibold">Estado</th>
                <th className="text-left p-4 text-text-dark-primary font-semibold">Usuario</th>
                <th className="text-left p-4 text-text-dark-primary font-semibold">Fecha Inicio</th>
                <th className="text-center p-4 text-text-dark-primary font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((delivery) => (
                <tr key={delivery.id} className="border-b border-border-dark-subtle hover:bg-dark-input transition-colors">
                  <td className="p-4">
                    <div className="flex items-center space-x-3">
                      <FontAwesomeIcon icon={faUser} className="text-accent-cyan" />
                      <div>
                        <div className="text-text-dark-primary font-semibold">
                          {delivery.nombre} {delivery.apellido}
                        </div>
                        <div className="text-text-dark-secondary text-sm flex items-center">
                          <FontAwesomeIcon icon={faIdCard} className="mr-1" />
                          DNI: {delivery.dni}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="space-y-1">
                      <div className="text-text-dark-primary flex items-center">
                        <FontAwesomeIcon icon={faPhone} className="mr-2 text-accent-cyan" />
                        {delivery.telefono}
                      </div>
                      <div className="text-text-dark-secondary text-sm flex items-center">
                        <FontAwesomeIcon icon={faEnvelope} className="mr-2" />
                        {delivery.email}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <FontAwesomeIcon icon={faCar} className="text-accent-cyan" />
                      <div>
                        <div className="text-text-dark-primary">
                          {delivery.vehiculo || 'No especificado'}
                        </div>
                        {delivery.patente && (
                          <div className="text-text-dark-secondary text-sm">
                            {delivery.patente}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getEstadoColor(delivery.estado)}`}>
                      {delivery.estado}
                    </span>
                    {delivery.pedidoActualId && (
                      <div className="text-xs text-text-dark-secondary mt-1">
                        Pedido: {delivery.pedidoActualId.slice(-8)}
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="text-text-dark-primary">
                      {delivery.usuario.username}
                    </div>
                    <div className="text-text-dark-secondary text-sm">
                      {delivery.usuario.auth0Id.slice(-8)}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <FontAwesomeIcon icon={faCalendar} className="text-accent-cyan" />
                      <span className="text-text-dark-primary">
                        {formatearFecha(delivery.fechaInicio)}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center space-x-2">
                      <button
                        onClick={() => openEditModal(delivery)}
                        className="p-2 text-accent-cyan hover:bg-dark-input rounded-lg transition-colors"
                        title="Editar"
                      >
                        <FontAwesomeIcon icon={faEdit} />
                      </button>
                      <button
                        onClick={() => handleDelete(delivery)}
                        className="p-2 text-red-400 hover:bg-dark-input rounded-lg transition-colors"
                        title="Eliminar"
                        disabled={delivery.estado === EstadoDelivery.OCUPADO}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-dark-primary/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl transform overflow-hidden rounded-xl bg-dark-surface p-6 shadow-card-dark">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-display font-bold text-text-dark-primary">
                {modalMode === 'create' ? 'Nuevo Delivery' : 'Editar Delivery'}
              </h3>
              <button
                onClick={closeModal}
                className="text-text-dark-secondary hover:text-text-dark-primary transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Apellido *
                  </label>
                  <input
                    type="text"
                    name="apellido"
                    value={formData.apellido}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    DNI *
                  </label>
                  <input
                    type="text"
                    name="dni"
                    value={formData.dni}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Teléfono *
                  </label>
                  <input
                    type="tel"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Usuario *
                  </label>
                  <select
                    name="idUsuario"
                    value={formData.idUsuario}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  >
                    <option value="">Seleccionar usuario</option>
                    {usuarios.map(usuario => (
                      <option key={usuario.id} value={usuario.id}>
                        {usuario.username} - {usuario.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Vehículo
                  </label>
                  <input
                    type="text"
                    name="vehiculo"
                    value={formData.vehiculo}
                    onChange={handleInputChange}
                    placeholder="Ej: Moto, Bicicleta, Auto"
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Patente
                  </label>
                  <input
                    type="text"
                    name="patente"
                    value={formData.patente}
                    onChange={handleInputChange}
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-text-dark-primary mb-2">
                    Fecha de Inicio *
                  </label>
                  <input
                    type="date"
                    name="fechaInicio"
                    value={formData.fechaInicio}
                    onChange={handleInputChange}
                    required
                    className="w-full p-3 bg-dark-input border border-border-dark-subtle rounded-lg text-text-dark-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-6">
                <EbButton
                  type="button"
                  onClick={closeModal}
                  btnType="ghost"
                >
                  Cancelar
                </EbButton>
                <EbButton
                  type="submit"
                  btnType="primary"
                >
                  {modalMode === 'create' ? 'Crear Delivery' : 'Actualizar Delivery'}
                </EbButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ABMDeliveries; 