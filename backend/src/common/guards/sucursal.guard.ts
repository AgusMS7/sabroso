import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { validate as isUUID } from 'uuid';
import type { Request } from 'express';
import { Sucursal } from 'src/domain/entities/sucursal.entity';
import { SKIP_SUCURSAL_KEY } from '../decorators/skip-sucursal.decorator';

interface SucursalRequest extends Request {
  sucursalId?: string;
}

@Injectable()
export class SucursalGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(Sucursal)
    private readonly sucursalRepository: Repository<Sucursal>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Verificar si el endpoint tiene el decorador @SkipSucursal
    const skipSucursal = this.reflector.getAllAndOverride<boolean>(
      SKIP_SUCURSAL_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (skipSucursal) {
      console.log(
        '🔄 [SucursalGuard] Endpoint marcado como @SkipSucursal, saltando validación',
      );
      return true;
    }

    const request = context.switchToHttp().getRequest<SucursalRequest>();

    // Debug: Log todos los headers recibidos
    console.log('🔍 [SucursalGuard] Headers recibidos:', {
      'x-sucursal-id': request.headers['x-sucursal-id'],
      'X-Sucursal-Id': request.headers['X-Sucursal-Id'],
      allHeaders: Object.keys(request.headers).filter((h) =>
        h.toLowerCase().includes('sucursal'),
      ),
    });

    // Obtener sucursalId del header X-Sucursal-Id
    const sucursalId = request.headers['x-sucursal-id'];

    console.log('🔍 [SucursalGuard] SucursalId extraído:', sucursalId);

    if (!sucursalId) {
      console.error('❌ [SucursalGuard] Header X-Sucursal-Id no encontrado');
      throw new BadRequestException('Header X-Sucursal-Id es requerido');
    }

    // Validar formato UUID
    if (typeof sucursalId !== 'string' || !isUUID(sucursalId)) {
      console.error(
        '❌ [SucursalGuard] Header X-Sucursal-Id no es UUID válido:',
        sucursalId,
      );
      throw new BadRequestException(
        'Header X-Sucursal-Id debe ser un UUID válido',
      );
    }

    // Validar que la sucursal existe y está activa
    const sucursal = await this.sucursalRepository.findOne({
      where: { id: sucursalId, activa: true },
    });

    if (!sucursal) {
      console.error(
        '❌ [SucursalGuard] Sucursal no válida o inactiva:',
        sucursalId,
      );
      throw new BadRequestException('Sucursal no válida o inactiva');
    }

    console.log('✅ [SucursalGuard] Sucursal válida:', sucursal.nombre);

    // Adjuntar sucursalId al request para uso posterior
    request.sucursalId = sucursalId;

    return true;
  }
}
