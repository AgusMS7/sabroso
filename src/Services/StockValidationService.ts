/**
 * Servicio de validación de stock en tiempo real
 * Verifica disponibilidad de ingredientes antes de permitir pedidos
 */

import { ArticuloManufacturadoService } from '../API/Services/ArticuloManufacturadoService';
import { IngredienteService } from '../API/Services/IngredienteService';
import { ArticuloManufacturadoDto } from '../API/Types/articulo.types';
import { IngredienteDto } from '../API/Types/ingrediente.types';
import { IdValidationUtils } from '../Utils/IdValidationUtils';

export interface StockValidationResult {
  isValid: boolean;
  errors: StockError[];
  warnings: StockWarning[];
  unavailableProducts: string[];
  summary: {
    totalProducts: number;
    availableProducts: number;
    unavailableProducts: number;
  };
}

export interface StockError {
  productId: string;
  productName: string;
  message: string;
  missingIngredients: IngredientStock[];
}

export interface StockWarning {
  productId: string;
  productName: string;
  message: string;
  lowStockIngredients: IngredientStock[];
}

export interface IngredientStock {
  ingredientId: string;
  ingredientName: string;
  required: number;
  available: number;
  unit: string;
  deficit: number;
}

export interface ProductQuantity {
  idArticuloManufacturado: string;
  cantidad: number;
}

export class StockValidationService {
  private static instance: StockValidationService;
  private articuloService: ArticuloManufacturadoService;
  private ingredienteService: IngredienteService;
  private cache: Map<string, any> = new Map();
  private cacheTimeout = 2 * 60 * 1000; // 2 minutos

  private constructor() {
    this.articuloService = ArticuloManufacturadoService.getInstance();
    this.ingredienteService = IngredienteService.getInstance();
  }

  public static getInstance(): StockValidationService {
    if (!StockValidationService.instance) {
      StockValidationService.instance = new StockValidationService();
    }
    return StockValidationService.instance;
  }

  /**
   * Valida el stock para una lista de productos con cantidades
   */
  public async validateStock(products: ProductQuantity[]): Promise<StockValidationResult> {
    try {
      const result: StockValidationResult = {
        isValid: true,
        errors: [],
        warnings: [],
        unavailableProducts: [],
        summary: {
          totalProducts: products.length,
          availableProducts: 0,
          unavailableProducts: 0
        }
      };

      // Validar cada producto
      for (const product of products) {
        const productValidation = await this.validateProductStock(product);
        
        if (!productValidation.isAvailable) {
          result.isValid = false;
          result.errors.push(productValidation.error!);
          result.unavailableProducts.push(product.idArticuloManufacturado);
        } else if (productValidation.warning) {
          result.warnings.push(productValidation.warning);
        }
      }

      // Actualizar resumen
      result.summary.availableProducts = products.length - result.errors.length;
      result.summary.unavailableProducts = result.errors.length;

      return result;
    } catch (error) {
      console.error('❌ Error en validación de stock:', error);
      throw new Error('Error al validar disponibilidad de productos');
    }
  }

  /**
   * Valida el stock para un producto específico
   */
  private async validateProductStock(product: ProductQuantity): Promise<{
    isAvailable: boolean;
    error?: StockError;
    warning?: StockWarning;
  }> {
    try {
      // Obtener información del producto
      const articuloInfo = await this.getProductWithIngredients(product.idArticuloManufacturado);
      
      if (!articuloInfo) {
        return {
          isAvailable: false,
          error: {
            productId: product.idArticuloManufacturado,
            productName: 'Producto no encontrado',
            message: 'El producto no existe o no está disponible',
            missingIngredients: []
          }
        };
      }

      // Validar ingredientes
      const ingredientValidation = await this.validateIngredients(
        articuloInfo.detalles || [],
        product.cantidad
      );

      if (ingredientValidation.missingIngredients.length > 0) {
        return {
          isAvailable: false,
          error: {
            productId: product.idArticuloManufacturado,
            productName: articuloInfo.denominacion,
            message: `Stock insuficiente para elaborar ${product.cantidad} unidad(es)`,
            missingIngredients: ingredientValidation.missingIngredients
          }
        };
      }

      // Verificar si hay ingredientes con stock bajo
      if (ingredientValidation.lowStockIngredients.length > 0) {
        return {
          isAvailable: true,
          warning: {
            productId: product.idArticuloManufacturado,
            productName: articuloInfo.denominacion,
            message: `Algunos ingredientes tienen stock bajo`,
            lowStockIngredients: ingredientValidation.lowStockIngredients
          }
        };
      }

      return { isAvailable: true };
    } catch (error) {
      console.error(`❌ Error validando producto ${product.idArticuloManufacturado}:`, error);
      return {
        isAvailable: false,
        error: {
          productId: product.idArticuloManufacturado,
          productName: 'Error de validación',
          message: 'Error al verificar disponibilidad del producto',
          missingIngredients: []
        }
      };
    }
  }

  /**
   * Obtiene información del producto con sus ingredientes
   */
  private async getProductWithIngredients(productId: string): Promise<ArticuloManufacturadoDto | null> {
    // Validar que el productId sea válido usando las utilidades
    if (!IdValidationUtils.isValidProductId(productId)) {
      console.error(`❌ ID de producto inválido en getProductWithIngredients: ${IdValidationUtils.sanitizeIdForLog(productId)}`);
      return null;
    }

    const cacheKey = `product_${productId}`;
    
    // Verificar cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const product = await this.articuloService.getArticuloById(productId);
      
      // Guardar en cache
      this.cache.set(cacheKey, {
        data: product,
        timestamp: Date.now()
      });

      return product;
    } catch (error) {
      console.error(`❌ Error obteniendo producto ${productId}:`, error);
      return null;
    }
  }

  /**
   * Valida los ingredientes requeridos para un producto
   */
  private async validateIngredients(
    detalles: any[],
    cantidadProducto: number
  ): Promise<{
    missingIngredients: IngredientStock[];
    lowStockIngredients: IngredientStock[];
  }> {
    const missingIngredients: IngredientStock[] = [];
    const lowStockIngredients: IngredientStock[] = [];

    for (const detalle of detalles) {
      const requiredQuantity = detalle.cantidad * cantidadProducto;
      const ingrediente = await this.getIngredientInfo(detalle.articuloInsumo?.id || detalle.idArticuloInsumo);
      
      if (!ingrediente) {
        continue; // Saltear ingredientes no encontrados
      }

      const availableStock = Number(ingrediente.stockActual);
      const minStock = Number(ingrediente.stockMinimo);

      if (availableStock < requiredQuantity) {
        // Stock insuficiente
        missingIngredients.push({
          ingredientId: ingrediente.id,
          ingredientName: ingrediente.denominacion,
          required: requiredQuantity,
          available: availableStock,
          unit: ingrediente.unidadMedida?.abreviatura || 'unidades',
          deficit: requiredQuantity - availableStock
        });
      } else if (availableStock - requiredQuantity < minStock) {
        // Stock bajo después del uso
        lowStockIngredients.push({
          ingredientId: ingrediente.id,
          ingredientName: ingrediente.denominacion,
          required: requiredQuantity,
          available: availableStock,
          unit: ingrediente.unidadMedida?.abreviatura || 'unidades',
          deficit: 0
        });
      }
    }

    return { missingIngredients, lowStockIngredients };
  }

  /**
   * Obtiene información de un ingrediente
   */
  private async getIngredientInfo(ingredientId: string): Promise<IngredienteDto | null> {
    if (!ingredientId) return null;

    const cacheKey = `ingredient_${ingredientId}`;
    
    // Verificar cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const ingredient = await this.ingredienteService.getIngredienteById(ingredientId);
      
      // Guardar en cache
      this.cache.set(cacheKey, {
        data: ingredient,
        timestamp: Date.now()
      });

      return ingredient;
    } catch (error) {
      console.error(`❌ Error obteniendo ingrediente ${ingredientId}:`, error);
      return null;
    }
  }

  /**
   * Valida si un producto específico está disponible
   */
  public async isProductAvailable(productId: string, quantity: number = 1): Promise<boolean> {
    const result = await this.validateStock([{ idArticuloManufacturado: productId, cantidad: quantity }]);
    return result.isValid;
  }

  /**
   * Obtiene productos disponibles de una lista
   */
  public async getAvailableProducts(products: ProductQuantity[]): Promise<ProductQuantity[]> {
    const validation = await this.validateStock(products);
    
    return products.filter(product => 
      !validation.unavailableProducts.includes(product.idArticuloManufacturado)
    );
  }

  /**
   * Limpia el cache
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * Obtiene estadísticas del cache
   */
  public getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }

  /**
   * Valida productos manufacturados que tengan al menos un ingrediente
   */
  public async validateProductHasIngredients(productId: string): Promise<{
    isValid: boolean;
    message: string;
    ingredientCount: number;
  }> {
    try {
      // Validar que el productId sea válido usando las utilidades
      if (!IdValidationUtils.isValidProductId(productId)) {
        console.error(`❌ ID de producto inválido recibido: ${IdValidationUtils.sanitizeIdForLog(productId)}`);
        return {
          isValid: false,
          message: 'ID de producto inválido',
          ingredientCount: 0
        };
      }

      const product = await this.getProductWithIngredients(productId);
      
      if (!product) {
        return {
          isValid: false,
          message: 'Producto no encontrado',
          ingredientCount: 0
        };
      }

      const ingredientCount = product.detalles?.length || 0;

      if (ingredientCount === 0) {
        return {
          isValid: false,
          message: 'El producto debe tener al menos un ingrediente para poder ser vendido',
          ingredientCount: 0
        };
      }

      return {
        isValid: true,
        message: `Producto válido con ${ingredientCount} ingrediente(s)`,
        ingredientCount
      };
    } catch (error) {
      console.error(`❌ Error validando ingredientes del producto ${productId}:`, error);
      return {
        isValid: false,
        message: 'Error al validar ingredientes del producto',
        ingredientCount: 0
      };
    }
  }
} 