
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { EmploymentType, JobStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// ======================================================
// CREATE JOB REQUEST
// ======================================================

export class CreateJobListingDto {
  @ApiProperty({
    description: 'Job title',
    example: 'Accountant',
  })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    description: 'Job location',
    example: 'Wayanad',
  })
  @IsString()
  @IsNotEmpty()
  location!: string;

  @ApiProperty({
    enum: EmploymentType,
    example: EmploymentType.full_time,
  })
  @IsEnum(EmploymentType)
  employmentType!: EmploymentType;

  @ApiProperty({
    description: 'Required experience',
    example: '4-6',
  })
  @IsString()
  @IsNotEmpty()
  experience!: string;

  @ApiProperty({
    description: 'Job description',
    example: 'We are looking for an experienced accountant.',
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({
    enum: JobStatus,
    example: JobStatus.open,
  })
  @IsEnum(JobStatus)
  status!: JobStatus;
}

// Preserve the existing PATCH validation contract:
// all job fields remain required.

export class UpdateJobListingDto extends PartialType(CreateJobListingDto) {}
// ======================================================
// JOB RESPONSE DATA
// ======================================================

// Fields returned in job listings and create/update responses.

export class JobListingResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'Accountant' })
  title!: string;

  @ApiProperty({ example: 'Wayanad' })
  location!: string;

  @ApiProperty({
    enum: EmploymentType,
    example: EmploymentType.full_time,
  })
  employmentType!: EmploymentType;

  @ApiProperty({ example: '4-6' })
  experience!: string;

  @ApiProperty({
    example: 'We are looking for an experienced accountant.',
  })
  description!: string;

  @ApiProperty({
    enum: JobStatus,
    example: JobStatus.open,
  })
  status!: JobStatus;
}

// Additional fields returned by the detail endpoint.

export class JobListingDetailsDto extends JobListingResponseDto {
  @ApiProperty({
    example: '2026-11-20T10:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-11-20T11:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  updatedAt!: Date;
}

// Additional field returned by create/update.

export class JobListingMutationDataDto extends JobListingResponseDto {
  @ApiProperty({
    example: '2026-11-20T10:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt!: Date;
}

// ======================================================
// PAGINATION
// ======================================================

export class JobListingPaginationDto {
  @ApiProperty({ example: 50 })
  total!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;

  @ApiProperty({ example: true })
  hasNextPage!: boolean;

  @ApiProperty({ example: false })
  hasPrevPage!: boolean;

  @ApiProperty({ nullable: true, type: String })
  nextCursor!: string | null;

  @ApiProperty({ nullable: true, type: String })
  prevCursor!: string | null;
}

// ======================================================
// STANDARD API RESPONSE DTOs
// ======================================================

export class JobListingListResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Job listings fetched successfully' })
  message!: string;

  @ApiProperty({ type: [JobListingResponseDto] })
  data!: JobListingResponseDto[];

  @ApiProperty({ type: JobListingPaginationDto })
  pagination!: JobListingPaginationDto;
}

export class JobListingDetailsResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Job listing fetched successfully' })
  message!: string;

  @ApiProperty({ type: JobListingDetailsDto })
  data!: JobListingDetailsDto;
}

export class JobListingMutationResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Job added successfully' })
  message!: string;

  @ApiProperty({ type: JobListingMutationDataDto })
  data!: JobListingMutationDataDto;
}

// ======================================================
// SOFT DELETE RESPONSE
// ======================================================

export class JobListingDeleteDataDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: true })
  isDeleted!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-24T09:02:41.939Z',
  })
  deletedAt!: Date;
}

export class JobListingDeleteResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Job listing deleted successfully',
  })
  message!: string;

  @ApiProperty({ type: JobListingDeleteDataDto })
  data!: JobListingDeleteDataDto;
}

// ======================================================
// PAGINATION QUERY
// ======================================================

export class JobListingQueryDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: 100,
    description: 'Number of jobs to return.',
    example: 20,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    description: 'Signed cursor returned by the previous response.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  cursor?: string;

  @ApiPropertyOptional({
    description: 'Pagination direction.',
    enum: ['next', 'prev'],
    default: 'next',
  })
  @IsOptional()
  @IsIn(['next', 'prev'])
  direction?: 'next' | 'prev' = 'next';
}
