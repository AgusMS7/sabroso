import { Module } from '@nestjs/common';
import { TestingController } from './testing.controller';

@Module({
  controllers: [TestingController],
  providers: [],
})
export class TestingModule {}
