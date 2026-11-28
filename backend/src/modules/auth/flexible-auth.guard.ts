import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { envConfig } from '../../config/envs';

interface JwtPayload {
  aud?: string | string[];
  sub?: string;
  email?: string;
  name?: string;
  nickname?: string;
  iss?: string;
  role?: string;
  roles?: string[] | string;
  'https://api-test/roles'?: string[] | string;
  'https://sabroso.com/roles'?: string[] | string;
  [key: string]: unknown;
}

interface JwtUser {
  sub?: string;
  email?: string;
  name?: string;
  nickname?: string;
  roles?: string[] | string;
  role?: string;
  [key: string]: unknown;
}

function normalizeRoles(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  if (typeof value === 'string') {
    return [value];
  }
  return [];
}

@Injectable()
export class FlexibleAuthGuard extends AuthGuard(['jwt-dev', 'jwt']) {
  canActivate(context: ExecutionContext) {
    // En desarrollo, intentar primero con jwt-dev, luego jwt
    // En producción, solo jwt
    return super.canActivate(context);
  }

  handleRequest<TUser = JwtUser | null>(
    err: Error | null,
    user: JwtUser | null,
    info: Error | null,
    context: ExecutionContext,
    _status?: unknown,
  ): TUser {
    const request = context.switchToHttp().getRequest<Request>();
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
            return payload as TUser;
          }
        } catch (decodeError) {
          const message =
            decodeError instanceof Error
              ? decodeError.message
              : String(decodeError);
          console.log('🔧 [DEV] No se pudo decodificar manualmente:', message);
        }
      }
    }

    return super.handleRequest<TUser>(err, user, info, context);
  }

  private decodeTokenManually(token: string): JwtUser | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;

      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64').toString(),
      ) as JwtPayload;

      // Verificar que es un token de desarrollo válido
      if (
        payload.iss === 'mock-auth0' ||
        payload.iss === 'https://dev-sfz5usnfj486o7f0.us.auth0.com/'
      ) {
        const roles = normalizeRoles(
          payload['https://api-test/roles'] || payload.roles || payload.role,
        );
        return {
          sub: payload.sub,
          email: payload.email,
          name: payload.name,
          nickname: payload.nickname,
          roles: roles.length ? roles : ['cliente'],
          role: payload.role || 'cliente',
          ...payload,
        };
      }

      return null;
    } catch (_error) {
      return null;
    }
  }
}
