import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { envConfig } from '../../config/envs';

@Injectable()
export class FlexibleAuthGuard extends AuthGuard(['jwt-dev', 'jwt']) {
  canActivate(context: ExecutionContext) {
    // En desarrollo, intentar primero con jwt-dev, luego jwt
    // En producción, solo jwt
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers?.authorization;

    console.log('🔧 [FlexibleAuthGuard] Procesando autenticación:', {
      hasAuthHeader: !!authHeader,
      authType: authHeader?.substring(0, 20) + '...',
      user: user ? { sub: user.sub, roles: user.roles } : null,
      error: err?.message,
      info: info?.message,
    });

    // Si hay error y estamos en desarrollo, intentar decodificar token manualmente
    if (err && envConfig.NODE_ENV === 'development') {
      console.log(
        '🔧 [DEV] Error de autenticación, probando decodificación manual:',
        err.message,
      );

      if (authHeader?.startsWith('Bearer ')) {
        try {
          const token = authHeader.substring(7);
          const payload = this.decodeTokenManually(token);

          if (payload) {
            console.log('🔧 [DEV] Token decodificado manualmente:', payload);
            return payload;
          }
        } catch (decodeError) {
          console.log(
            '🔧 [DEV] No se pudo decodificar manualmente:',
            decodeError.message,
          );
        }
      }
    }

    return super.handleRequest(err, user, info, context);
  }

  private decodeTokenManually(token: string): any | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;

      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());

      // Verificar que es un token de desarrollo válido
      if (
        payload.iss === 'mock-auth0' ||
        payload.iss === 'https://dev-sfz5usnfj486o7f0.us.auth0.com/'
      ) {
        return {
          sub: payload.sub,
          email: payload.email,
          name: payload.name,
          nickname: payload.nickname,
          roles: payload['https://api-test/roles'] ||
            payload.roles || [payload.role] || ['cliente'],
          role: payload.role || 'cliente',
          ...payload,
        };
      }

      return null;
    } catch (error) {
      return null;
    }
  }
}
