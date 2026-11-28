import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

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
export class JwtDevStrategy extends PassportStrategy(Strategy, 'jwt-dev') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: true, // Ignorar expiración en desarrollo
      secretOrKey: 'development-secret', // Clave fija para desarrollo
      algorithms: ['HS256'], // Algoritmo simple para desarrollo
    });
  }

  validate(payload: JwtPayload): JwtUser {
    console.log('🔧 [DEV] JWT Payload validado:', payload);

    // Verificar que es un token de desarrollo
    if (
      payload.iss !== 'mock-auth0' &&
      payload.iss !== 'https://dev-sfz5usnfj486o7f0.us.auth0.com/'
    ) {
      throw new UnauthorizedException('Invalid issuer for dev mode');
    }

    // Extraer roles de diferentes posibles ubicaciones
    const roles = normalizeRoles(
      payload['https://api-test/roles'] || payload.roles || payload.role,
    );

    console.log('🔧 [DEV] Roles extraídos:', roles);

    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      nickname: payload.nickname,
      roles: roles,
      role: roles[0] || 'cliente',
      ...payload,
    };
  }
}
