import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import * as jwksRsa from 'jwks-rsa';
import { envConfig } from '../../config/envs';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${envConfig.AUTH0_ISSUER_URI}.well-known/jwks.json`,
      }),
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      audience: envConfig.AUTH0_AUDIENCE,
      issuer: envConfig.AUTH0_ISSUER_URI,
      algorithms: ['RS256'],
    });
  }

  async validate(payload: any) {
    // Validar audiencia manualmente (opcional, ya lo hace passport-jwt)
    if (!payload.aud || !payload.aud.includes(envConfig.AUTH0_AUDIENCE)) {
      throw new UnauthorizedException('Invalid audience');
    }

    // Extraer roles de diferentes posibles ubicaciones
    let roles: string[] = [];
    if (payload['https://api-test/roles']) {
      roles = Array.isArray(payload['https://api-test/roles'])
        ? payload['https://api-test/roles']
        : [payload['https://api-test/roles']];
    } else if (payload['https://sabroso.com/roles']) {
      roles = Array.isArray(payload['https://sabroso.com/roles'])
        ? payload['https://sabroso.com/roles']
        : [payload['https://sabroso.com/roles']];
    } else if (payload.roles) {
      roles = Array.isArray(payload.roles) ? payload.roles : [payload.roles];
    } else if (payload.role) {
      roles = [payload.role];
    }

    console.log('🔧 [JWT] ======= DEBUGGING JWT PAYLOAD =======');
    console.log('🔧 [JWT] Payload completo:', JSON.stringify(payload, null, 2));
    console.log('🔧 [JWT] Todas las keys del payload:', Object.keys(payload));
    console.log('🔧 [JWT] Buscando roles en:');
    console.log(
      '  - payload["https://api-test/roles"]:',
      payload['https://api-test/roles'],
    );
    console.log(
      '  - payload["https://sabroso.com/roles"]:',
      payload['https://sabroso.com/roles'],
    );
    console.log('  - payload.roles:', payload.roles);
    console.log('  - payload.role:', payload.role);
    console.log('🔧 [JWT] Roles extraídos FINAL:', roles);
    console.log('🔧 [JWT] ================================');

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
