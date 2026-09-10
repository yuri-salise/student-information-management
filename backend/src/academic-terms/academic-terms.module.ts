import { Module } from '@nestjs/common';
import { AcademicTermsService } from './academic-terms.service.js';
import { AcademicTermsController } from './academic-terms.controller.js';

@Module({
  controllers: [AcademicTermsController],
  providers: [AcademicTermsService],
  exports: [AcademicTermsService],
})
export class AcademicTermsModule {}
