import { Module } from '@nestjs/common';
import { CourseOfferingsService } from './course-offerings.service.js';
import { CourseOfferingsController } from './course-offerings.controller.js';

@Module({
  controllers: [CourseOfferingsController],
  providers: [CourseOfferingsService],
  exports: [CourseOfferingsService],
})
export class CourseOfferingsModule {}
