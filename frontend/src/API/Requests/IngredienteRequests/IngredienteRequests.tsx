
import { ingredienteService } from '../../Services/IngredienteService';
import { UpdateStockDto } from '../../Services/IngredienteService';

/**
 * Función para actualizar el stock de un ingrediente
 */
export const updateStock = async (
  id: number, 
  cantidad: number, 
  precio: number, 
  token: string
) => {
  const stockData: UpdateStockDto = {
    stock: cantidad,
    precio: precio
  };
  
  return await ingredienteService.updateStock(id.toString(), stockData, token);
};