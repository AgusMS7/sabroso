// Definición de la interfaz PaginationMetadata que faltaba
export interface PaginationMetadata {
  totalItems: number;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
}

// Implementación de la función getPagingData que faltaba
export const getPagingData = <T>(
  data: T[],
  page: number,
  limit: number,
): PaginationMetadata => {
  return {
    totalItems: data.length,
    itemsPerPage: limit,
    currentPage: page,
    totalPages: Math.ceil(data.length / limit) || 1,
  };
};
