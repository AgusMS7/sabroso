import { plainToInstance } from 'class-transformer';
import { Type } from '@nestjs/common';

/**
 * Transforma una entidad a un DTO específico
 */
export function toDto<T, V>(dto: Type<T>, data: V): T {
  return plainToInstance(dto, data, {
    excludeExtraneousValues: true,
    enableImplicitConversion: true,
  });
}

/**
 * Transforma un array de entidades a un array de DTOs
 */
export function toDtoList<T, V>(dto: Type<T>, data: V[]): T[] {
  return plainToInstance(dto, data, {
    excludeExtraneousValues: true,
    enableImplicitConversion: true,
  });
}
