import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { isAxiosError } from 'axios';

import { PrismaService } from 'src/database/prisma.service';
import {
  PaginationService,
  SortField,
} from 'src/shared/utils/pagination.service';
import { UtilityService } from 'src/shared/services/utility.service';

import { OneSignalService } from './onesignal.service';

import {
  PushNotificationsQueryDto,
  SendPushNotificationDto,
} from './dtos/push-notification.dto';

const PUSH_NOTIFICATIONS_ORDER: SortField[] = [
  {
    field: 'createdAt',
    direction: 'desc',
    type: 'date',
  },
  {
    field: 'id',
    direction: 'desc',
    type: 'string',
  },
];

const PUSH_NOTIFICATION_LIST_SELECT = {
  id: true,
  title: true,
  message: true,
  url: true,
  category: true,
  status: true,
  oneSignalId: true,
  sentAt: true,
  createdAt: true,
  sentBy: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} as const;

const PUSH_NOTIFICATION_DETAILS_SELECT = {
  ...PUSH_NOTIFICATION_LIST_SELECT,
  updatedAt: true,
} as const;

@Injectable()
export class PushNotificationsService {
  private readonly logger = new Logger(PushNotificationsService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly oneSignalService: OneSignalService,
    private readonly pagination: PaginationService,
    private readonly utilityService: UtilityService,
  ) {}

  /**
   * Admin: create and send a push notification.
   *
   * Existing delivery workflow is preserved:
   * 1. Create notification history with pending status.
   * 2. Change status to sending.
   * 3. Send notification through OneSignal.
   * 4. Mark it sent or failed.
   */
  async sendNotification(
    dto: SendPushNotificationDto,
    adminId: string,
  ) {
    // Step 1: Save notification history.
    const notification =
      await this.prismaService.pushNotification.create({
        data: {
          title: dto.title,
          message: dto.message,
          url: dto.url || null,
          category: dto.category,
          status: 'pending',
          sentById: adminId,
        },
      });

    // Step 2: Mark notification as sending.
    await this.prismaService.pushNotification.update({
      where: {
        id: notification.id,
      },
      data: {
        status: 'sending',
      },
    });

    // Step 3: Send through OneSignal.
    let oneSignalResponse;

    try {
      oneSignalResponse =
        await this.oneSignalService.sendNotification(
          dto.title,
          dto.message,
          dto.url,
        );

      // HTTP 200 does not always mean that OneSignal
      // actually created a notification.
      if (!oneSignalResponse.id) {
        throw new Error(
          `OneSignal did not create the notification: ${JSON.stringify(
            oneSignalResponse.errors ?? 'No notification ID returned',
          )}`,
        );
      }
    } catch (error) {
      const errorDetails = isAxiosError(error)
        ? error.response?.data
        : error instanceof Error
          ? error.message
          : error;

      this.logger.error(
        'OneSignal notification failed',
        JSON.stringify(errorDetails),
      );

      try {
        await this.prismaService.pushNotification.update({
          where: {
            id: notification.id,
          },
          data: {
            status: 'failed',
          },
        });
      } catch (updateError) {
        this.logger.error(
          'Failed to update notification status',
          updateError instanceof Error
            ? updateError.stack
            : String(updateError),
        );
      }

      throw new InternalServerErrorException(
        'Failed to send push notification',
      );
    }

    // Step 4: OneSignal accepted the notification.
    // Update history separately so an accepted notification
    // is not incorrectly marked as failed if this update fails.
    try {
      const updatedNotification =
        await this.prismaService.pushNotification.update({
          where: {
            id: notification.id,
          },
          data: {
            status: 'sent',
            oneSignalId: oneSignalResponse.id,
            sentAt: new Date(),
          },
        });

      return this.utilityService.createResponse(
        'success',
        'Push notification submitted successfully',
        {
          notification: updatedNotification,
        },
      );
    } catch (error) {
      this.logger.error(
        `OneSignal accepted notification ${oneSignalResponse.id}, but database history update failed`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Notification was accepted by OneSignal, but its history could not be updated',
      );
    }
  }

  /**
   * Admin: retrieve notification history with detailed pagination.
   *
   * No notification history records are filtered or deleted.
   */
  async getAllNotifications(query: PushNotificationsQueryDto) {
    try {
      const result = await this.pagination.paginate({
        order: PUSH_NOTIFICATIONS_ORDER,
        limit: query.limit ?? 20,
        cursor: query.cursor,
        direction: query.direction ?? 'next',

        count: () =>
          this.prismaService.pushNotification.count(),

        fetch: (args) =>
          this.prismaService.pushNotification.findMany({
            ...args,
            select: PUSH_NOTIFICATION_LIST_SELECT,
          }),

        map: (row) => row,
      });

      return this.utilityService.createResponse(
        'success',
        'Push notification history fetched successfully',
        result.items,
        result.pagination,
      );
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        'Failed to fetch push notification history',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Failed to fetch push notification history',
      );
    }
  }

  /**
   * Admin: retrieve a specific notification.
   */
  async getNotificationById(id: string) {
    try {
      const notification =
        await this.prismaService.pushNotification.findUnique({
          where: {
            id,
          },
          select: PUSH_NOTIFICATION_DETAILS_SELECT,
        });

      if (!notification) {
        throw new NotFoundException('Push notification not found');
      }

      return this.utilityService.createResponse(
        'success',
        'Push notification fetched successfully',
        {
          notification,
        },
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        'Failed to fetch push notification',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Failed to fetch push notification',
      );
    }
  }
}