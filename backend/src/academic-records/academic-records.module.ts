import { Module } from '@nestjs/common';
import { AcademicRecordsService } from './academic-records.service.js';
import { AcademicRecordsController } from './academic-records.controller.js';

@Module({
  controllers: [AcademicRecordsController],
  providers: [AcademicRecordsService],
  exports: [AcademicRecordsService],
})
export class AcademicRecordsModule {}
