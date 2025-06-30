import { Module } from '@nestjs/common';
import { JwtStrategy } from './jwt-auth.strategy';

@Module({
  providers: [JwtStrategy],
})
export class JwtAuthModule {}