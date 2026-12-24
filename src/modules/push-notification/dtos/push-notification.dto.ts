import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  PushNotificationCategory,
  PushNotificationStatus,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/* ---------- Request DTOs ---------- */

export class SendPushNotificationDto {
  @ApiProperty({
    description: 'Title displayed in the browser notification.',
    example: 'New Job Vacancy!',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @ApiProperty({
    description: 'Message displayed in the browser notification.',
    example: 'We are hiring! Check out our latest job openings.',
    maxLength: 250,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(250)
  message!: string;

  @ApiPropertyOptional({
    description: 'Optional URL opened when the user clicks the notification.',
    example: 'https://www.thijar.com/careers',
    maxLength: 2048,
  })
  @IsOptional()
  @IsUrl({
    require_protocol: true,
  })
  @MaxLength(2048)
  url?: string;

  @ApiProperty({
    description: 'Category of the notification.',
    enum: PushNotificationCategory,
    example: PushNotificationCategory.job_vacancy,
  })
  @IsEnum(PushNotificationCategory)
  category!: PushNotificationCategory;
}

export class PushNotificationsQueryDto {
  @ApiPropertyOptional({
    description: 'Number of notifications to retrieve per request.',
    example: 20,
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
    description: 'Opaque cursor returned by the previous response.',
    example: 'eyJ...',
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
  direction?: 'next' | 'prev';
}

/* ---------- Nested response DTOs ---------- */

export class PushNotificationSenderDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ nullable: true })
  name!: string | null;

  @ApiProperty()
  email!: string;
}

/**
 * Notification returned after sending.
 * Matches the full PushNotification Prisma record returned by update().
 */
export class SentPushNotificationDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  message!: string;

  @ApiProperty({ nullable: true })
  url!: string | null;

  @ApiProperty({ enum: PushNotificationCategory })
  category!: PushNotificationCategory;

  @ApiProperty({ enum: PushNotificationStatus })
  status!: PushNotificationStatus;

  @ApiProperty({ nullable: true })
  oneSignalId!: string | null;

  @ApiProperty({ nullable: true })
  sentById!: string | null;

  @ApiProperty({ nullable: true })
  sentAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

/**
 * Notification returned in the history list.
 * Matches the actual select in the list endpoint.
 */
export class PushNotificationListItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  message!: string;

  @ApiProperty({ nullable: true })
  url!: string | null;

  @ApiProperty({ enum: PushNotificationCategory })
  category!: PushNotificationCategory;

  @ApiProperty({ enum: PushNotificationStatus })
  status!: PushNotificationStatus;

  @ApiProperty({ nullable: true })
  oneSignalId!: string | null;

  @ApiProperty({ nullable: true })
  sentAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({
    type: PushNotificationSenderDto,
    nullable: true,
  })
  sentBy!: PushNotificationSenderDto | null;
}

/**
 * Notification returned by the detail endpoint.
 */
export class PushNotificationDetailsDto extends PushNotificationListItemDto {
  @ApiProperty()
  updatedAt!: Date;
}

/* ---------- Response data wrappers ---------- */

export class SentPushNotificationDataDto {
  @ApiProperty({ type: SentPushNotificationDto })
  notification!: SentPushNotificationDto;
}

export class PushNotificationDetailsDataDto {
  @ApiProperty({ type: PushNotificationDetailsDto })
  notification!: PushNotificationDetailsDto;
}

/* ---------- Standard API response DTOs ---------- */

export class SendPushNotificationResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Push notification submitted successfully',
  })
  message!: string;

  @ApiProperty({ type: SentPushNotificationDataDto })
  data!: SentPushNotificationDataDto;
}

export class PushNotificationsListResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Push notification history fetched successfully',
  })
  message!: string;

  @ApiProperty({ type: [PushNotificationListItemDto] })
  data!: PushNotificationListItemDto[];

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description: 'Pagination metadata.',
  })
  pagination!: Record<string, unknown>;
}

export class PushNotificationDetailsResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({
    example: 'Push notification fetched successfully',
  })
  message!: string;

  @ApiProperty({ type: PushNotificationDetailsDataDto })
  data!: PushNotificationDetailsDataDto;
}