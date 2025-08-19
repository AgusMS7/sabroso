import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class SucursalInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    
    // Obtener sucursalId del header
    const sucursalId = request.headers['x-sucursal-id'];
    
    if (sucursalId) {
      request.sucursalId = sucursalId;
    }
    
    return next.handle();
  }
}
