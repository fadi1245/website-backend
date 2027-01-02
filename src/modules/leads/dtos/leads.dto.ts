import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeadStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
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

export class CreateLeadsDto {
  @ApiProperty({
    example: 'Customer',
    maxLength: 150,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({
    example: 'customer@gmail.com',
    maxLength: 250,
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(250)
  email?: string;

  @ApiPropertyOptional({
    example: '1234567890',
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({
    example: 'My Company',
    maxLength: 150,
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  company?: string;

  @ApiProperty({
    example: 'Accounting',
    description: 'Service requested.',
  })
  @IsString()
  @IsNotEmpty()
  service!: string;

  @ApiProperty({
    example: true,
    description: 'Consent to contact via phone.',
  })
  @IsBoolean()
  phoneConsent!: boolean;

  @ApiPropertyOptional({
    example: 'I am interested in your services.',
    maxLength: 5000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  message?: string;
}

/**
 * Admin: update only the lead status.
 */
export class UpdateLeadsDto {
  @ApiProperty({
    description: 'Updated lead status.',
    enum: LeadStatus,
    example: LeadStatus.contacted,
  })
  @IsEnum(LeadStatus)
  status!: LeadStatus;
}

/**
 * Admin: cursor-based pagination.
 */
export class LeadsQueryDto {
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
  @IsIn(['next', 'prev'])
  direction?: 'next' | 'prev';
}

/* ---------- Data DTOs ---------- */

export class LeadResponseDataDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ nullable: true })
  email!: string | null;

  @ApiProperty({ nullable: true })
  phone!: string | null;

  @ApiProperty({ nullable: true })
  company!: string | null;

  @ApiProperty()
  service!: string;

  @ApiProperty()
  phoneConsent!: boolean;

  @ApiProperty({ nullable: true })
  phoneConsentAt!: Date | null;

  @ApiProperty({ nullable: true })
  message!: string | null;

  @ApiProperty({ enum: LeadStatus })
  status!: LeadStatus;

  @ApiProperty()
  receivedAt!: Date;

  @ApiProperty()
  updatedAt?: Date;
}

export class LeadListItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ nullable: true })
  email!: string | null;

  @ApiProperty({ nullable: true })
  phone!: string | null;

  @ApiProperty({ nullable: true })
  company!: string | null;

  @ApiProperty()
  service!: string;

  @ApiProperty()
  phoneConsent!: boolean;

  @ApiProperty({ enum: LeadStatus })
  status!: LeadStatus;

  @ApiProperty({ nullable: true })
   message!: string | null;

  @ApiProperty()
  receivedAt!: Date;
}

export class LeadDeleteDataDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  deletedAt!: Date;
}

/* ---------- Data wrappers ---------- */

export class LeadDataWrapperDto {
  @ApiProperty({ type: LeadResponseDataDto })
  lead!: LeadResponseDataDto;
}

/* ---------- Standard API responses ---------- */

export class CreateLeadsResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Lead added successfully' })
  message!: string;

  @ApiProperty({ type: LeadDataWrapperDto })
  data!: LeadDataWrapperDto;
}

export class UpdateLeadsResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Lead updated successfully' })
  message!: string;

  @ApiProperty({ type: LeadDataWrapperDto })
  data!: LeadDataWrapperDto;
}

export class LeadDetailsResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Lead fetched successfully' })
  message!: string;

  @ApiProperty({ type: LeadDataWrapperDto })
  data!: LeadDataWrapperDto;
}

export class LeadsListResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Leads fetched successfully' })
  message!: string;

  @ApiProperty({ type: [LeadListItemDto] })
  data!: LeadListItemDto[];

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Pagination metadata.',
  })
  pagination!: Record<string, unknown>;
}

export class DeleteLeadResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Lead deleted successfully' })
  message!: string;

  @ApiProperty({ type: LeadDeleteDataDto })
  data!: LeadDeleteDataDto;
}