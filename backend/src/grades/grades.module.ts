import { Module } from '@nestjs/common';
import { GradesService } from './grades.service.js';
import { GradesController } from './grades.controller.js';

@Module({
  controllers: [GradesController],
  providers: [GradesService],
  exports: [GradesService],
})
export class GradesModule {}
