import { Module } from '@nestjs/common';
import { JwtStrategy } from './jwt-auth.strategy';
import { JwtDevStrategy } from './jwt-dev.strategy';
import { envConfig } from '../../config/envs';

const providers = [JwtStrategy];

// En modo desarrollo, agregar también la estrategia de desarrollo
if (envConfig.NODE_ENV === 'development') {
  providers.push(JwtDevStrategy);
  console.log('🔧 [DEV] Estrategia JWT de desarrollo habilitada');
}

@Module({
  providers: providers,
})
export class JwtAuthModule {}
