import { 
  CarritoUnificado, 
  ValidacionCarrito, 
  AltaPedidoDesdeCarrito,
  ItemCarrito,
  TipoProductoCarrito 
} from '../Interfaces/ClientSide/DetallePedido';

// Configuración de la API
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export class CarritoUnificadoService {
  private static readonly BASE_URL = `${API_BASE_URL}/pedidos`;

  /**
   * Validar carrito antes de crear pedido
   */
  static async validarCarrito(carrito: CarritoUnificado, token?: string): Promise<ValidacionCarrito> {
    try {
      const response = await fetch(`${this.BASE_URL}/validar-carrito`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(carrito)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al validar carrito');
      }

      return await response.json();
    } catch (error) {
      console.error('Error validando carrito:', error);
      throw error;
    }
  }

  /**
   * Crear pedido desde carrito
   */
  static async crearPedidoDesdeCarrito(datos: AltaPedidoDesdeCarrito, token?: string): Promise<any> {
    try {
      const response = await fetch(`${this.BASE_URL}/alta-desde-carrito`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(datos)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear pedido');
      }

      return await response.json();
    } catch (error) {
      console.error('Error creando pedido desde carrito:', error);
      throw error;
    }
  }

  /**
   * Helpers para el manejo del carrito
   */
  
  // Agregar ítem al carrito
  static agregarItem(carrito: CarritoUnificado, nuevoItem: ItemCarrito): CarritoUnificado {
    const existingIndex = carrito.items.findIndex(
      item => item.idProducto === nuevoItem.idProducto && item.tipo === nuevoItem.tipo
    );

    const nuevosItems = [...carrito.items];

    if (existingIndex >= 0) {
      // Actualizar cantidad existente
      nuevosItems[existingIndex] = {
        ...nuevosItems[existingIndex],
        cantidad: nuevosItems[existingIndex].cantidad + nuevoItem.cantidad
      };
    } else {
      // Agregar nuevo ítem
      nuevosItems.push(nuevoItem);
    }

    return {
      ...carrito,
      items: nuevosItems
    };
  }

  // Remover ítem del carrito
  static removerItem(carrito: CarritoUnificado, idProducto: string, tipo: TipoProductoCarrito): CarritoUnificado {
    return {
      ...carrito,
      items: carrito.items.filter(item => !(item.idProducto === idProducto && item.tipo === tipo))
    };
  }

  // Actualizar cantidad de ítem
  static actualizarCantidad(
    carrito: CarritoUnificado, 
    idProducto: string, 
    tipo: TipoProductoCarrito, 
    nuevaCantidad: number
  ): CarritoUnificado {
    if (nuevaCantidad <= 0) {
      return this.removerItem(carrito, idProducto, tipo);
    }

    const nuevosItems = carrito.items.map(item => {
      if (item.idProducto === idProducto && item.tipo === tipo) {
        return { ...item, cantidad: nuevaCantidad };
      }
      return item;
    });

    return {
      ...carrito,
      items: nuevosItems
    };
  }

  // Limpiar carrito
  static limpiarCarrito(): CarritoUnificado {
    return {
      items: [],
      observacionesGenerales: ''
    };
  }

  // Contar total de ítems
  static contarItems(carrito: CarritoUnificado): number {
    return carrito.items.reduce((total, item) => total + item.cantidad, 0);
  }

  // Validar si el carrito está vacío
  static estaVacio(carrito: CarritoUnificado): boolean {
    return carrito.items.length === 0;
  }

  // Crear ítem para artículo manufacturado
  static crearItemManufacturado(idProducto: string, cantidad: number, observaciones?: string): ItemCarrito {
    return {
      tipo: TipoProductoCarrito.ARTICULO_MANUFACTURADO,
      idProducto,
      cantidad,
      observaciones
    };
  }

  // Crear ítem para artículo insumo
  static crearItemInsumo(idProducto: string, cantidad: number, observaciones?: string): ItemCarrito {
    return {
      tipo: TipoProductoCarrito.ARTICULO_INSUMO,
      idProducto,
      cantidad,
      observaciones
    };
  }

  // Crear ítem para promoción
  static crearItemPromocion(idProducto: string, cantidad: number, observaciones?: string): ItemCarrito {
    return {
      tipo: TipoProductoCarrito.PROMOCION,
      idProducto,
      cantidad,
      observaciones
    };
  }
}
