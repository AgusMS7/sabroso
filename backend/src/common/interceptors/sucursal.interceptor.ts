import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';

interface SucursalRequest {
  headers: Record<string, string | string[] | undefined>;
  sucursalId?: string | string[];
}

@Injectable()
export class SucursalInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<SucursalRequest>();

    // Obtener sucursalId del header
    const sucursalId = request.headers['x-sucursal-id'];

    if (sucursalId) {
      request.sucursalId = sucursalId;
    }

    return next.handle();
  }
}
