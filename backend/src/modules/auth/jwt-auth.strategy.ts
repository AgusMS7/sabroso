import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import * as jwksRsa from 'jwks-rsa';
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

  validate(payload: JwtPayload): JwtUser {
    const aud = payload.aud;
    const hasAudience = Array.isArray(aud)
      ? aud.includes(envConfig.AUTH0_AUDIENCE)
      : typeof aud === 'string'
        ? aud.includes(envConfig.AUTH0_AUDIENCE)
        : false;
    if (!hasAudience) {
      throw new UnauthorizedException('Invalid audience');
    }

    const roles = normalizeRoles(
      payload['https://api-test/roles'] ||
        payload['https://sabroso.com/roles'] ||
        payload.roles ||
        payload.role,
    );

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
