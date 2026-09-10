import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { DatabaseModule } from './database/database.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ProgramsModule } from './programs/programs.module.js';
import { CoursesModule } from './courses/courses.module.js';
import { AcademicTermsModule } from './academic-terms/academic-terms.module.js';
import { StudentsModule } from './students/students.module.js';
import { CourseOfferingsModule } from './course-offerings/course-offerings.module.js';
import { EnrollmentsModule } from './enrollments/enrollments.module.js';
import { GradesModule } from './grades/grades.module.js';
import { AcademicRecordsModule } from './academic-records/academic-records.module.js';

@Module({
  imports: [
    DatabaseModule,
    UsersModule,
    AuthModule,
    ProgramsModule,
    CoursesModule,
    AcademicTermsModule,
    StudentsModule,
    CourseOfferingsModule,
    EnrollmentsModule,
    GradesModule,
    AcademicRecordsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
