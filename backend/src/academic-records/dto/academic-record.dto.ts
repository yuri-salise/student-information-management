import { ApiProperty } from '@nestjs/swagger';

export class CourseRecordDto {
  @ApiProperty() courseCode: string;
  @ApiProperty() courseTitle: string;
  @ApiProperty() credits: number;
  @ApiProperty() section: string;
  @ApiProperty({ nullable: true }) numericGrade: number | null;
  @ApiProperty({ nullable: true }) letterGrade: string | null;
  @ApiProperty({ nullable: true }) remarks: string | null;
  @ApiProperty() status: string;
}

export class TermRecordDto {
  @ApiProperty() termId: string;
  @ApiProperty() termCode: string;
  @ApiProperty() termName: string;
  @ApiProperty() academicYear: string;
  @ApiProperty() semester: string;
  @ApiProperty({ type: [CourseRecordDto] }) courses: CourseRecordDto[];
  @ApiProperty() termCreditsAttempted: number;
  @ApiProperty() termCreditsEarned: number;
  @ApiProperty({ nullable: true }) termGpa: number | null;
}

export class CumulativeSummaryDto {
  @ApiProperty() totalCreditsAttempted: number;
  @ApiProperty() totalCreditsEarned: number;
  @ApiProperty({ nullable: true }) cumulativeGpa: number | null;
  @ApiProperty() academicStanding: string;
}

export class AcademicRecordDto {
  @ApiProperty() studentId: string;
  @ApiProperty() studentNumber: string;
  @ApiProperty() fullName: string;
  @ApiProperty() email: string;
  @ApiProperty() programCode: string;
  @ApiProperty() programName: string;
  @ApiProperty() yearLevel: number;
  @ApiProperty() status: string;
  @ApiProperty({ type: [TermRecordDto] }) terms: TermRecordDto[];
  @ApiProperty({ type: CumulativeSummaryDto }) summary: CumulativeSummaryDto;
}
