import { useState, useEffect, useCallback } from 'react';
import { 
  UsuarioService, 
  ClienteService, 
  DomicilioService, 
  PedidoService, 
  CategoriaService,
  ArticuloManufacturadoService,
  IngredienteService,
  FacturaService,
  RankingService,
  RegistroService,
  type Usuario,
  type Cliente,
  type Domicilio,
  type Pedido,
  type Categoria,
  type ArticuloManufacturado,
  type ArticuloInsumo,
  type Factura,
  type PaginatedResponse
} from '../Services';
import { EstadoPedido } from '../Types/pedido.types';
import { ResultadoRegistro } from '../Types/registro.types';

// Estados base para operaciones CRUD
interface BaseState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface ListState<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  pagination?: PaginatedResponse<T>;
}

// Hook genérico para operaciones CRUD
function useBaseOperations<T>(service: any, entityName: string) {
  const [createState, setCreateState] = useState<BaseState<T>>({
    data: null,
    loading: false,
    error: null
  });

  const [updateState, setUpdateState] = useState<BaseState<T>>({
    data: null,
    loading: false,
    error: null
  });

  const [deleteState, setDeleteState] = useState<BaseState<boolean>>({
    data: null,
    loading: false,
    error: null
  });

  const create = useCallback(async (data: Partial<T>) => {
    setCreateState({ data: null, loading: true, error: null });
    try {
      const result = await service.create(data);
      setCreateState({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : `Error al crear ${entityName}`;
      setCreateState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, [service, entityName]);

  const update = useCallback(async (id: string, data: Partial<T>) => {
    setUpdateState({ data: null, loading: true, error: null });
    try {
      const result = await service.update(id, data);
      setUpdateState({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : `Error al actualizar ${entityName}`;
      setUpdateState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, [service, entityName]);

  const remove = useCallback(async (id: string, hard = false) => {
    setDeleteState({ data: null, loading: true, error: null });
    try {
      const result = hard ? await service.hardDelete(id) : await service.softDelete(id);
      setDeleteState({ data: true, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : `Error al eliminar ${entityName}`;
      setDeleteState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, [service, entityName]);

  return {
    create: { ...createState, execute: create },
    update: { ...updateState, execute: update },
    delete: { ...deleteState, execute: remove }
  };
}

// Hook para obtener una entidad por ID
function useEntity<T>(service: any, id: string | null, dependencies: any[] = []) {
  const [state, setState] = useState<BaseState<T>>({
    data: null,
    loading: false,
    error: null
  });

  const fetchEntity = useCallback(async () => {
    if (!id) return;
    
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await service.getById(id);
      setState({ data: result, loading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al obtener datos';
      setState({ data: null, loading: false, error: errorMessage });
    }
  }, [service, id, ...dependencies]);

  useEffect(() => {
    fetchEntity();
  }, [fetchEntity]);

  return { ...state, refetch: fetchEntity };
}

// Hook para obtener listas de entidades
function useEntityList<T>(service: any, dependencies: any[] = []) {
  const [state, setState] = useState<ListState<T>>({
    data: [],
    loading: false,
    error: null
  });

  const fetchList = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await service.getAll();
      setState({ data: result, loading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al obtener lista';
      setState({ data: [], loading: false, error: errorMessage });
    }
  }, [service, ...dependencies]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  return { ...state, refetch: fetchList };
}

// Hooks específicos para cada entidad

// Usuario
export const useUsuario = (id: string | null) => {
  return useEntity<Usuario>(UsuarioService, id);
};

export const useUsuarios = () => {
  return useEntityList<Usuario>(UsuarioService);
};

export const useUsuarioOperations = () => {
  const operations = useBaseOperations<Usuario>(UsuarioService, 'usuario');
  
  const [verificarExistencia, setVerificarExistencia] = useState<BaseState<boolean>>({
    data: null,
    loading: false,
    error: null
  });
  const verificarExiste = useCallback(async (email: string, auth0Id: string, token?: string) => {
    setVerificarExistencia({ data: null, loading: true, error: null });
    try {
      const result = await UsuarioService.verificarExistencia(email, auth0Id, token);
      setVerificarExistencia({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al verificar usuario';
      setVerificarExistencia({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...operations,
    verificarExistencia: { ...verificarExistencia, execute: verificarExiste }
  };
};

// Cliente
export const useCliente = (id: string | null) => {
  return useEntity<Cliente>(ClienteService, id);
};

export const useClientes = () => {
  return useEntityList<Cliente>(ClienteService);
};

export const useClienteOperations = () => {
  const operations = useBaseOperations<Cliente>(ClienteService, 'cliente');

  const [buscarPorAuth0, setBuscarPorAuth0] = useState<BaseState<Cliente>>({
    data: null,
    loading: false,
    error: null
  });

  const buscarPorAuth0Id = useCallback(async (auth0Id: string) => {
    setBuscarPorAuth0({ data: null, loading: true, error: null });
    try {
      const result = await ClienteService.buscarPorAuth0Id(auth0Id);
      setBuscarPorAuth0({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al buscar cliente';
      setBuscarPorAuth0({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...operations,
    buscarPorAuth0: { ...buscarPorAuth0, execute: buscarPorAuth0Id }
  };
};

// Domicilio
export const useDomicilio = (id: string | null) => {
  return useEntity<Domicilio>(DomicilioService, id);
};

export const useDomicilios = () => {
  return useEntityList<Domicilio>(DomicilioService);
};

export const useDomicilioOperations = () => {
  return useBaseOperations<Domicilio>(DomicilioService, 'domicilio');
};

// Pedido
export const usePedido = (id: string | null) => {
  return useEntity<Pedido>(PedidoService, id);
};

export const usePedidos = () => {
  return useEntityList<Pedido>(PedidoService);
};

export const usePedidoOperations = () => {
  const operations = useBaseOperations<Pedido>(PedidoService, 'pedido');

  const [cambiarEstado, setCambiarEstado] = useState<BaseState<Pedido>>({
    data: null,
    loading: false,
    error: null
  });
  const cambiarEstadoPedido = useCallback(async (id: string, nuevoEstado: EstadoPedido) => {
    setCambiarEstado({ data: null, loading: true, error: null });
    try {
      const result = await PedidoService.cambiarEstado(id, nuevoEstado);
      setCambiarEstado({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al cambiar estado';
      setCambiarEstado({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...operations,
    cambiarEstado: { ...cambiarEstado, execute: cambiarEstadoPedido }
  };
};

// Categoría
export const useCategoria = (id: string | null) => {
  return useEntity<Categoria>(CategoriaService, id);
};

export const useCategorias = () => {
  return useEntityList<Categoria>(CategoriaService);
};

export const useCategoriaOperations = () => {
  return useBaseOperations<Categoria>(CategoriaService, 'categoría');
};

// Artículo Manufacturado
export const useArticuloManufacturado = (id: string | null) => {
  return useEntity<ArticuloManufacturado>(ArticuloManufacturadoService, id);
};

export const useArticulosManufacturados = () => {
  return useEntityList<ArticuloManufacturado>(ArticuloManufacturadoService);
};

export const useArticuloManufacturadoOperations = () => {
  return useBaseOperations<ArticuloManufacturado>(ArticuloManufacturadoService, 'artículo manufacturado');
};

// Ingrediente
export const useIngrediente = (id: string | null) => {
  return useEntity<ArticuloInsumo>(IngredienteService, id);
};

export const useIngredientes = () => {
  return useEntityList<ArticuloInsumo>(IngredienteService);
};

export const useIngredienteOperations = () => {
  return useBaseOperations<ArticuloInsumo>(IngredienteService, 'ingrediente');
};

// Factura  
export const useFactura = (id: string | null) => {
  return useEntity<Factura>(FacturaService, id);
};

export const useFacturas = () => {
  return useEntityList<Factura>(FacturaService);
};

export const useFacturaOperations = () => {
  return useBaseOperations<Factura>(FacturaService, 'factura');
};

// Ranking
export const useRanking = () => {
  const [state, setState] = useState<BaseState<any>>({
    data: null,
    loading: false,    error: null
  });
  const fetchRanking = useCallback(async (fechaInicio: string, fechaFin: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await RankingService.getRanking({ 
        fechaDesde: fechaInicio, 
        fechaHasta: fechaFin 
      });
      setState({ data: result, loading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al obtener ranking';
      setState({ data: null, loading: false, error: errorMessage });
    }  }, []);

  return { ...state, fetchRanking };
};

// Registro
export const useRegistro = () => {
  const [state, setState] = useState<BaseState<ResultadoRegistro>>({
    data: null,
    loading: false,
    error: null
  });

  const registrarCompleto = useCallback(async (datosRegistro: any) => {
    setState({ data: null, loading: true, error: null });
    try {
      const result = await RegistroService.registroCompleto(datosRegistro);
      setState({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error en el registro';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return { ...state, execute: registrarCompleto };
};

// Hook para manejo de formularios con los servicios
export const useFormWithService = <T>(service: any, initialData: Partial<T> = {}) => {
  const [formData, setFormData] = useState<Partial<T>>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = useCallback((field: keyof T, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field as string]) {
      setErrors(prev => ({ ...prev, [field as string]: '' }));
    }
  }, [errors]);
  const validateField = useCallback((_field: keyof T, _value: any) => {
    // Aquí se pueden agregar validaciones específicas
    return '';
  }, []);

  const submitCreate = useCallback(async () => {
    setIsSubmitting(true);
    try {
      const result = await service.create(formData);
      setFormData(initialData);
      setErrors({});
      return result;
    } catch (error) {
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [service, formData, initialData]);

  const submitUpdate = useCallback(async (id: string) => {
    setIsSubmitting(true);
    try {
      const result = await service.update(id, formData);
      return result;
    } catch (error) {
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [service, formData]);

  return {
    formData,
    errors,
    isSubmitting,
    updateField,
    validateField,
    submitCreate,
    submitUpdate,
    setFormData,
    setErrors,
    reset: () => {
      setFormData(initialData);
      setErrors({});
    }
  };
};
