
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateClientLogosDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ApiProperty({
    description: 'Company name',
    example: 'ABC Company',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;
}

export class UpdateClientLogosDto extends PartialType(
  CreateClientLogosDto,
) {}

// Individual logo response

export class ClientLogosResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    description:
      'Temporary link to the logo image. Use it directly as the img src.',
  })
  imageUrl!: string;
}

// Pagination metadata

export class ClientLogosPaginationDto {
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

// Standard list response

export class ClientLogosListDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Client Logos Fetched Successfully',
  })
  message!: string;

  @ApiProperty({ type: [ClientLogosResponseDto] })
  data!: ClientLogosResponseDto[];

  @ApiProperty({ type: ClientLogosPaginationDto })
  pagination!: ClientLogosPaginationDto;
}

// Standard create/update response

export class ClientLogoMutationResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Client logo created successfully',
  })
  message!: string;

  @ApiProperty({ type: ClientLogosResponseDto })
  data!: ClientLogosResponseDto;
}

// Soft-delete response data

export class ClientLogoDeleteDataDto {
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

export class ClientLogoDeleteResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Client logo deleted successfully',
  })
  message!: string;

  @ApiProperty({ type: ClientLogoDeleteDataDto })
  data!: ClientLogoDeleteDataDto;
}
