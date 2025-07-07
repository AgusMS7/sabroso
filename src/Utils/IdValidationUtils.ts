/**
 * Utilidades para validación de UUIDs y IDs
 */

export class IdValidationUtils {
  /**
   * Valida si un string es un UUID válido
   */
  static isValidUUID(uuid: string): boolean {
    if (!uuid || typeof uuid !== 'string') {
      return false;
    }
    
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid.trim());
  }

  /**
   * Valida si un ID es válido (no undefined, null, vacío)
   */
  static isValidId(id: any): boolean {
    if (id === null || id === undefined) {
      return false;
    }
    
    const idStr = String(id).trim();
    return idStr !== '' && idStr !== 'undefined' && idStr !== 'null';
  }

  /**
   * Valida si un ID es válido Y es un UUID válido
   */
  static isValidProductId(id: any): boolean {
    return this.isValidId(id) && this.isValidUUID(String(id));
  }

  /**
   * Filtra una lista de IDs manteniendo solo los válidos
   */
  static filterValidUUIDs(ids: any[]): string[] {
    return ids
      .filter(id => this.isValidProductId(id))
      .map(id => String(id).trim());
  }

  /**
   * Sanitiza un ID para logging seguro
   */
  static sanitizeIdForLog(id: any): string {
    if (id === null) return 'null';
    if (id === undefined) return 'undefined';
    return `"${String(id)}"`;
  }
}
