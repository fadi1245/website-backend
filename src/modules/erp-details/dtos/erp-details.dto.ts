
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUrl, MaxLength } from 'class-validator';

// ======================================================
// Installer request DTOs
// ======================================================

export class UploadInstallerDto {
  @ApiProperty({
    description: 'Installer version entered by admin',
    example: '2.4.1',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  version!: string;
}

export class UpdateInstallerDto {
  @ApiProperty({
    description: 'New installer version',
    example: '2.5.0',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  version!: string;
}

// ======================================================
// Installer response DTOs
// ======================================================

// Full release record returned after uploading.
// These fields match the existing Prisma create response.

export class InstallerReleaseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: '2.4.1' })
  version!: string;

  @ApiProperty({ example: 'THIJAR-ERP-Setup.exe' })
  fileName!: string;

  @ApiProperty({
    description: 'Internal S3 object key',
    example: 'installers/erp-a1b2c3.exe',
  })
  fileKey!: string;

  @ApiProperty({ example: 115343360 })
  sizeBytes!: number;

  @ApiProperty({ nullable: true, type: String })
  checksumSha256!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-19T05:30:00.000Z',
  })
  uploadedAt!: Date;
}

// Installer details returned by get and update operations.

export class InstallerDetailsDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'THIJAR-ERP-Setup.exe' })
  fileName!: string;

  @ApiProperty({ example: '2.4.1' })
  version!: string;

  @ApiProperty({ example: 115343360 })
  sizeBytes!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-19T05:30:00.000Z',
  })
  uploadedAt!: Date;
}

export class UploadInstallerDataDto {
  @ApiProperty({ type: InstallerReleaseDto })
  release!: InstallerReleaseDto;
}

export class GetInstallerDataDto {
  @ApiProperty({
    type: InstallerDetailsDto,
    nullable: true,
  })
  installer!: InstallerDetailsDto | null;
}

export class UpdateInstallerDataDto {
  @ApiProperty({ type: InstallerDetailsDto })
  installer!: InstallerDetailsDto;
}

// ======================================================
// Web-link request DTO
// ======================================================

export class CreateWebDto {
  @ApiProperty({
    description: 'Website URL',
    example: 'https://www.example.com',
  })
  @IsString()
  @IsNotEmpty()
  @IsUrl({
    require_protocol: true,
    protocols: ['http', 'https'],
  })
  @MaxLength(255)
  WebLink!: string;
}

// ======================================================
// Web-link response DTOs
// ======================================================

export class WebLinkDetailsDto {
  @ApiProperty({
    example: 'thijar_web',
    description: 'Setting key',
  })
  key!: string;

  @ApiProperty({
    example: 'https://www.example.com',
    description: 'Saved website URL',
  })
  value!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-19T11:43:28.692Z',
  })
  updatedAt!: Date;
}

export class SaveWebLinkDataDto {
  @ApiProperty({ type: WebLinkDetailsDto })
  WebLink!: WebLinkDetailsDto;
}

export class GetWebLinkDataDto {
  @ApiProperty({
    example: 'https://www.example.com',
    description: 'Currently configured website URL',
  })
  webLink!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-19T10:53:28.594Z',
  })
  updatedAt!: Date;
}

// ======================================================
// Standard API response DTOs
// ======================================================

export class UploadInstallerResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'ERP installer uploaded successfully' })
  message!: string;

  @ApiProperty({ type: UploadInstallerDataDto })
  data!: UploadInstallerDataDto;
}

export class GetInstallerResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'ERP installer fetched successfully' })
  message!: string;

  @ApiProperty({ type: GetInstallerDataDto })
  data!: GetInstallerDataDto;
}

export class UpdateInstallerResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Installer version updated successfully' })
  message!: string;

  @ApiProperty({ type: UpdateInstallerDataDto })
  data!: UpdateInstallerDataDto;
}

export class DeleteInstallerResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Installer deleted successfully' })
  message!: string;
}

export class SaveWebLinkResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Web link saved successfully' })
  message!: string;

  @ApiProperty({ type: SaveWebLinkDataDto })
  data!: SaveWebLinkDataDto;
}

export class GetWebLinkResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Web link retrieved successfully' })
  message!: string;

  @ApiProperty({ type: GetWebLinkDataDto })
  data!: GetWebLinkDataDto;
}
