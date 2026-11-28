export interface BaseAPI {
  entity: Base;
}
export interface Base {
  id?: string;
  createdAt?: string; // ISO Date string
  updatedAt?: string; // ISO Date string
  deletedAt?: string | null; // ISO Date string, permite null si no está borrado
}
