import { Module } from '@nestjs/common';
import { TestingController } from './testing.controller';
import { HealthController } from './health.controller';

@Module({
  controllers: [TestingController, HealthController],
  providers: [],
})
export class TestingModule {}
