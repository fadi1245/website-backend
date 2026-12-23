
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export const CONTACT_KINDS = [
  'email',
  'phone',
  'location',
  'other',
] as const;

export type ContactKindValue = (typeof CONTACT_KINDS)[number];

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateContactInfoDto {
  @ApiProperty({ enum: CONTACT_KINDS, description: 'Sets the icon shown on the website' })
  @IsIn(CONTACT_KINDS, { message: 'Choose email, phone, location or other' })
  kind!: ContactKindValue;

  @ApiProperty({ maxLength: 60, example: 'Sales email' })
  @Transform(trim)
  @IsString({ message: 'Enter a label' })
  @MinLength(1, { message: 'Enter a label' })
  @MaxLength(60, { message: 'Label can be up to 60 characters' })
  label!: string;

  @ApiProperty({ maxLength: 300, example: 'sales@thijar.com' })
  @Transform(trim)
  @IsString({ message: 'Enter the contact detail' })
  @MinLength(1, { message: 'Enter the contact detail' })
  @MaxLength(300, { message: 'Contact detail can be up to 300 characters' })
  value!: string;
}

export class UpdateContactInfoDto extends PartialType(CreateContactInfoDto) {}

// Individual admin contact response

export class ContactInfoResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: CONTACT_KINDS })
  kind!: ContactKindValue;

  @ApiProperty()
  label!: string;

  @ApiProperty()
  value!: string;

  @ApiProperty()
  sortOrder!: number;
}

// Individual public contact response

export class PublicContactInfoResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: CONTACT_KINDS })
  kind!: ContactKindValue;

  @ApiProperty()
  label!: string;

  @ApiProperty()
  value!: string;
}

// Pagination metadata

export class ContactInfoPaginationDto {
  @ApiProperty({ example: 50 })
  total!: number;

  @ApiProperty({ example: 5 })
  limit!: number;

  @ApiProperty({ example: 10 })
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

// Standard admin list response

export class ContactInfoListDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Contact information fetched successfully' })
  message!: string;

  @ApiProperty({ type: [ContactInfoResponseDto] })
  data!: ContactInfoResponseDto[];

  @ApiProperty({ type: ContactInfoPaginationDto })
  pagination!: ContactInfoPaginationDto;
}

// Standard public list response

export class PublicContactInfoListDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Contact information fetched successfully' })
  message!: string;

  @ApiProperty({ type: [PublicContactInfoResponseDto] })
  data!: PublicContactInfoResponseDto[];

  @ApiProperty({ type: ContactInfoPaginationDto })
  pagination!: ContactInfoPaginationDto;
}

// Create/update response

export class ContactInfoMutationResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Contact detail created successfully' })
  message!: string;

  @ApiProperty({ type: ContactInfoResponseDto })
  data!: ContactInfoResponseDto;
}

// Soft-delete data

export class ContactInfoDeleteDataDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: true })
  isDeleted!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-23T09:02:41.939Z',
  })
  deletedAt!: Date;
}

// Standard delete response

export class ContactInfoDeleteResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Contact detail deleted successfully' })
  message!: string;

  @ApiProperty({ type: ContactInfoDeleteDataDto })
  data!: ContactInfoDeleteDataDto;
}
