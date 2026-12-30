import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AdminRoute } from 'src/core/decorators/admin-route.decorator';
import { CurrentAdmin } from 'src/core/decorators/current-admin.decorator';

import type { AuthenticatedAdmin } from 'src/core/interfaces/jwt-payload.interface';

import { PushNotificationsService } from './push-notification.service';

import {
  PushNotificationDetailsResponseDto,
  PushNotificationsListResponseDto,
  PushNotificationsQueryDto,
  SendPushNotificationDto,
  SendPushNotificationResponseDto,
} from './dtos/push-notification.dto';

@ApiTags('Push Notifications')
@Controller()
export class PushNotificationsController {
  constructor(
    private readonly pushNotificationsService: PushNotificationsService,
  ) {}

  /**
   * Admin: send a push notification.
   */
  @AdminRoute('Push notifications')
  @Post('admin/push-notifications')
  @ApiOperation({
    summary: 'Send push notification',
    description:
      'Allows an authenticated admin to send a browser push notification to all subscribed users through OneSignal. The notification is recorded in the database with its delivery status.',
  })
  @ApiBody({
    type: SendPushNotificationDto,
    description: 'Notification details.',
  })
  @ApiCreatedResponse({
    type: SendPushNotificationResponseDto,
    description: 'Push notification submitted successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid notification details.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description:
      'Notification delivery failed, or OneSignal accepted the notification but its history could not be updated.',
  })
  async sendNotification(
    @Body() dto: SendPushNotificationDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
  ) {
    return this.pushNotificationsService.sendNotification(
      dto,
      admin.id,
    );
  }

  /**
   * Admin: retrieve notification history.
   */
  @AdminRoute('Push notifications')
  @Get('admin/push-notifications')
  @ApiOperation({
    summary: 'Get all push notifications',
    description:
      'Returns push notification history using cursor-based pagination, ordered by creation date, newest first. Includes notification category, delivery status and the admin who sent each notification.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 20,
    description: 'Number of notifications per request. Defaults to 20.',
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    type: String,
    description: 'Opaque cursor returned by the previous response.',
  })
  @ApiQuery({
    name: 'direction',
    required: false,
    enum: ['next', 'prev'],
    example: 'next',
    description: 'Pagination direction. Defaults to next.',
  })
  @ApiOkResponse({
    type: PushNotificationsListResponseDto,
    description: 'Push notification history retrieved successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination limit, cursor or direction.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to fetch push notification history.',
  })
  async getAllNotifications(
    @Query() query: PushNotificationsQueryDto,
  ) {
    return this.pushNotificationsService.getAllNotifications(query);
  }

  /**
   * Admin: retrieve one notification by ID.
   */
  @AdminRoute('Push notifications')
  @Get('admin/push-notifications/:id')
  @ApiOperation({
    summary: 'Get push notification by ID',
    description:
      'Returns the complete details of a specific push notification, including its delivery status, OneSignal ID, timestamps and sender information.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the push notification.',
    example: 'b018dbc2-ab59-4af2-b766-e6bb16f5d759',
  })
  @ApiOkResponse({
    type: PushNotificationDetailsResponseDto,
    description: 'Push notification retrieved successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid notification ID. A valid UUID is required.',
  })
  @ApiNotFoundResponse({
    description: 'Push notification not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to fetch push notification.',
  })
  async getNotificationById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.pushNotificationsService.getNotificationById(id);
  }
}