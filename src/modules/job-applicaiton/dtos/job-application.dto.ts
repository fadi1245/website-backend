import { ApplicationStatus } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateApplicationDto {
  @ApiProperty({
    description: 'ID of the job listing.',
    format: 'uuid',
  })
  @IsUUID()
  jobId: string;

  @ApiProperty({ example: 'Mohammed Fadi', maxLength: 150 })
  @IsString()
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: 'fadi@example.com', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: '+919876543210', maxLength: 20 })
  @IsString()
  @MaxLength(20)
  phone: string;

  @ApiPropertyOptional({
    example: 'I am interested in applying for this position.',
    maxLength: 3000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  coverNote?: string;
}

export class UpdateApplicationStatusDto {
  @ApiProperty({
    enum: ApplicationStatus,
    example: ApplicationStatus.contacted,
    description: 'The new application status.',
  })
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus;
}

export class ApplicationQueryDto {
  @ApiPropertyOptional({
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    description: 'Opaque pagination cursor.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  cursor?: string;

  @ApiPropertyOptional({
    enum: ['next', 'prev'],
    default: 'next',
  })
  @IsOptional()
  direction?: 'next' | 'prev';

  @ApiPropertyOptional({
    enum: ApplicationStatus,
    description: 'Filter applications by status.',
  })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}

/* ---------- Application data DTOs ---------- */

export class CreatedApplicationDetailsDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ nullable: true })
  jobId: string | null;

  @ApiProperty()
  jobTitle: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  coverNote: string;

  @ApiProperty({ enum: ApplicationStatus })
  status: ApplicationStatus;

  @ApiProperty()
  cvFileName: string;

  @ApiProperty()
  cvContentType: string;

  @ApiProperty()
  cvSizeBytes: number;

  @ApiProperty()
  appliedAt: Date;
}

export class ApplicationDetailsDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  jobTitle: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  coverNote: string;

  @ApiProperty({ enum: ApplicationStatus })
  status: ApplicationStatus;

  @ApiProperty()
  appliedAt: Date;
}

export class ApplicationListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  jobTitle: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  appliedAt: Date;

  @ApiProperty({ enum: ApplicationStatus })
  status: ApplicationStatus;

  @ApiProperty({ nullable: true })
  jobId: string | null;

  @ApiProperty()
  email: string;
}

export class ApplicationStatusDataDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: ApplicationStatus })
  status: ApplicationStatus;
}

export class ApplicationDeleteDataDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  isDeleted: boolean;

  @ApiProperty()
  deletedAt: Date;
}

/* ---------- Standard response wrappers ---------- */

export class CreatedApplicationDataDto {
  @ApiProperty({ type: CreatedApplicationDetailsDto })
  application: CreatedApplicationDetailsDto;
}

export class ApplicationDetailsDataDto {
  @ApiProperty({ type: ApplicationDetailsDto })
  application: ApplicationDetailsDto;
}

export class CvDownloadDataDto {
  @ApiProperty({
    example: 'https://example-bucket.s3.amazonaws.com/...',
  })
  cvDownloadUrl: string;
}

export class ApplicationStatusResponseDataDto {
  @ApiProperty({ type: ApplicationStatusDataDto })
  application: ApplicationStatusDataDto;
}

export class ApplicationPaginationDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Pagination metadata returned by PaginationService.',
  })
  pagination: Record<string, unknown>;
}

export class CreateApplicationResponseDto {
  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: CreatedApplicationDataDto })
  data: CreatedApplicationDataDto;
}

export class ApplicationDetailsResponseDto {
  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: ApplicationDetailsDataDto })
  data: ApplicationDetailsDataDto;
}

export class ApplicationListResponseDto {
  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: [ApplicationListItemDto] })
  data: ApplicationListItemDto[];

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
  })
  pagination: Record<string, unknown>;
}

export class CvDownloadResponseDto {
  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: CvDownloadDataDto })
  data: CvDownloadDataDto;
}

export class UpdateApplicationStatusResponseDto {
  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: ApplicationStatusResponseDataDto })
  data: ApplicationStatusResponseDataDto;
}

export class DeleteApplicationResponseDto {
  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty()
  message: string;

  @ApiProperty({ type: ApplicationDeleteDataDto })
  data: ApplicationDeleteDataDto;
}
