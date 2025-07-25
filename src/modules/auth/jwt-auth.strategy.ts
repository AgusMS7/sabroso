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
    // Extraer roles personalizados
    const roles = payload['https://api-test/roles'] || [];
    return { ...payload, roles };
  }
}
