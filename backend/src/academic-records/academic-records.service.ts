import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { AcademicRecordDto, TermRecordDto, CourseRecordDto } from './dto/academic-record.dto.js';

@Injectable()
export class AcademicRecordsService {
  constructor(private prisma: PrismaService) {}

  async getStudentAcademicRecord(studentId: string): Promise<AcademicRecordDto> {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: {
        program: true,
        enrollments: {
          include: {
            grade: true,
            courseOffering: {
              include: {
                course: true,
                term: true,
              },
            },
          },
          orderBy: {
            courseOffering: {
              term: {
                startDate: 'asc',
              },
            },
          },
        },
      },
    });

    if (!student) {
      throw new NotFoundException(`Student with ID "${studentId}" was not found.`);
    }

    // Group enrollments by term
    const termMap = new Map<string, { term: any; enrollments: any[] }>();

    for (const enrollment of student.enrollments) {
      const term = enrollment.courseOffering.term;
      if (!termMap.has(term.id)) {
        termMap.set(term.id, { term, enrollments: [] });
      }
      termMap.get(term.id)!.enrollments.push(enrollment);
    }

    let overallWeightedGradeSum = 0;
    let overallGradedUnits = 0;
    let totalCreditsAttempted = 0;
    let totalCreditsEarned = 0;

    const terms: TermRecordDto[] = [];

    for (const [, { term, enrollments }] of termMap) {
      let termWeightedGradeSum = 0;
      let termGradedUnits = 0;
      let termAttempted = 0;
      let termEarned = 0;

      const courses: CourseRecordDto[] = [];

      for (const e of enrollments) {
        const course = e.courseOffering.course;
        const isDropped = e.status === 'DROPPED';
        const credits = isDropped ? 0 : course.credits;

        if (!isDropped) {
          termAttempted += credits;
        }

        const isPassed =
          Boolean(e.grade) &&
          e.grade?.remarks !== 'Failed' &&
          e.grade?.remarks !== 'Incomplete' &&
          e.grade?.remarks !== 'INC' &&
          (e.grade?.remarks === 'Passed' || (e.grade?.numericGrade !== undefined && e.grade?.numericGrade !== null && e.grade.numericGrade <= 3.0));
        if (isPassed) {
          termEarned += credits;
        }

        // An incomplete has no final grade yet, so it stays out of the average.
        const isIncomplete = ['Incomplete', 'INC'].includes(e.grade?.remarks ?? '');
        if (e.grade && !isDropped && !isIncomplete) {
          termWeightedGradeSum += e.grade.numericGrade * course.credits;
          termGradedUnits += course.credits;

          overallWeightedGradeSum += e.grade.numericGrade * course.credits;
          overallGradedUnits += course.credits;
        }

        courses.push({
          courseCode: course.code,
          courseTitle: course.title,
          credits: course.credits,
          section: e.courseOffering.section,
          numericGrade: e.grade ? e.grade.numericGrade : null,
          letterGrade: e.grade ? e.grade.letterGrade : null,
          remarks: e.grade ? e.grade.remarks : null,
          status: e.status,
        });
      }

      totalCreditsAttempted += termAttempted;
      totalCreditsEarned += termEarned;

      const termGpa =
        termGradedUnits > 0
          ? Math.round((termWeightedGradeSum / termGradedUnits) * 100) / 100
          : null;

      terms.push({
        termId: term.id,
        termCode: term.code,
        termName: term.name,
        academicYear: term.academicYear,
        semester: term.semester,
        courses,
        termCreditsAttempted: termAttempted,
        termCreditsEarned: termEarned,
        termGpa,
      });
    }

    const cumulativeGpa =
      overallGradedUnits > 0
        ? Math.round((overallWeightedGradeSum / overallGradedUnits) * 100) / 100
        : null;

    let academicStanding = 'Good Standing';
    if (cumulativeGpa === null) {
      academicStanding = 'No Grades Recorded';
    } else if (cumulativeGpa <= 1.5) {
      academicStanding = "Dean's List (First Honors)";
    } else if (cumulativeGpa <= 1.75) {
      academicStanding = "Dean's List (Second Honors)";
    } else if (cumulativeGpa <= 3.0) {
      academicStanding = 'Good Standing';
    } else if (cumulativeGpa <= 3.25) {
      academicStanding = 'Academic Warning';
    } else {
      academicStanding = 'Academic Probation';
    }

    return {
      studentId: student.id,
      studentNumber: student.studentNumber,
      fullName: `${student.firstName} ${student.lastName}`,
      email: student.email,
      programCode: student.program.code,
      programName: student.program.name,
      yearLevel: student.yearLevel,
      status: student.status,
      terms,
      summary: {
        totalCreditsAttempted,
        totalCreditsEarned,
        cumulativeGpa,
        academicStanding,
      },
    };
  }
}
