import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { envConfig } from '../../config/envs';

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

  async validate(payload: any) {
    console.log('🔧 [DEV] JWT Payload validado:', payload);

    // Verificar que es un token de desarrollo
    if (
      payload.iss !== 'mock-auth0' &&
      payload.iss !== 'https://dev-sfz5usnfj486o7f0.us.auth0.com/'
    ) {
      throw new UnauthorizedException('Invalid issuer for dev mode');
    }

    // Extraer roles de diferentes posibles ubicaciones
    let roles: string[] = [];
    if (payload['https://api-test/roles']) {
      roles = Array.isArray(payload['https://api-test/roles'])
        ? payload['https://api-test/roles']
        : [payload['https://api-test/roles']];
    } else if (payload.roles) {
      roles = Array.isArray(payload.roles) ? payload.roles : [payload.roles];
    } else if (payload.role) {
      roles = [payload.role];
    }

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
