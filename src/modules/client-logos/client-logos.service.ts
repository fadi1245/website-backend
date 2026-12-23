
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from 'src/database/prisma.service';
import { AuditService } from 'src/shared/utils/audit.service';
import {
  PaginationService,
  SortField,
} from 'src/shared/utils/pagination.service';
import { PaginationQueryDto } from 'src/shared/dtos/pagination-query.dto';
import { S3Service } from 'src/shared/utils/S3.service';
import { UtilityService } from 'src/shared/services/utility.service';

import {
  ClientLogosResponseDto,
  CreateClientLogosDto,
  UpdateClientLogosDto,
} from './dtos/client-logos.dto';

import { ClientLogosPaginationQueryDto } from './dtos/client-logos-pagination-query.dto';

export interface Actor {
  adminId: string;
  ip?: string;
}

// Database fields required for mapping a logo response.
interface ClientLogoRow {
  id: string;
  name: string;
  imageKey: string;
}

const CLIENT_ORDER: SortField[] = [
  { field: 'sortOrder', direction: 'asc', type: 'number' },
  { field: 'createdAt', direction: 'asc', type: 'date' },
  { field: 'id', direction: 'asc', type: 'string' },
];

const ADMIN_SELECT = {
  id: true,
  name: true,
  imageKey: true,
} as const;

const LIST_SELECT = {
  ...ADMIN_SELECT,
  createdAt: true,
  sortOrder: true,
} as const;

const DEFAULT_LIMIT = 100;

@Injectable()
export class ClientLogosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pagination: PaginationService,
    private readonly audit: AuditService,
    private readonly s3Service: S3Service,
    private readonly utilityService: UtilityService,
  ) {}

  // Database row -> response DTO.
  // The bucket is private, so each logo receives a temporary signed URL.
  private toDto = async (
    row: ClientLogoRow,
  ): Promise<ClientLogosResponseDto> => ({
    id: row.id,
    name: row.name,
    imageUrl: await this.s3Service.getSignedUrlObject(row.imageKey),
  });

  /**
   * Get active client logos with bidirectional cursor pagination.
   * Used by both public and admin endpoints.
   */
  async getLogos(query: ClientLogosPaginationQueryDto) {
    const activeFilter = {
      isDeleted: false,
    };

    const result = await this.pagination.paginate({
      order: CLIENT_ORDER,
      limit: query.limit ?? DEFAULT_LIMIT,
      cursor: query.cursor,
      direction: query.direction ?? 'next',
      where: activeFilter,
      count: () =>
        this.prisma.clientLogo.count({
          where: activeFilter,
        }),
      fetch: (args) =>
        this.prisma.clientLogo.findMany({
          ...args,
          select: LIST_SELECT,
        }),
      map: this.toDto,
    });

    return this.utilityService.createResponse(
      'success',
      'Client Logos Fetched Successfully',
      result.items,
      result.pagination,
    );
  }

  /**
   * Create a client logo.
   */
  async createLogos(
    dto: CreateClientLogosDto,
    actor: Actor,
    image: Express.Multer.File,
  ) {
    // Upload to S3 before creating the database record.
    const imageKey = await this.s3Service.uploadImage(image);

    let created: ClientLogoRow;

    try {
      created = await this.prisma.clientLogo.create({
        data: {
          name: dto.name,
          imageKey,
        },
        select: ADMIN_SELECT,
      });
    } catch (error) {
      console.error('Prisma create failed:', error);

      // Clean up the uploaded image if database creation fails.
      try {
        await this.s3Service.deleteObject(imageKey);
      } catch (cleanupError) {
        console.error(
          'Failed to clean up uploaded logo from S3:',
          cleanupError,
        );
      }

      throw new InternalServerErrorException(
        'Failed to save client logo to database',
      );
    }

    const createdLogo = await this.toDto(created);

    // Actor information is retained for future audit logging.
    void actor;

    return this.utilityService.createResponse(
      'success',
      'Client logo created successfully',
      createdLogo,
    );
  }

  /**
   * Update client logo name, image, or both.
   */
  async updateClientLogos(
    id: string,
    dto: UpdateClientLogosDto,
    actor: Actor,
    image?: Express.Multer.File,
  ) {
    if (dto.name === undefined && !image) {
      throw new BadRequestException({
        error: 'validation_failed',
        message: 'Send a new name, a new image, or both.',
      });
    }

    const existing = await this.prisma.clientLogo.findFirst({
      where: {
        id,
        isDeleted: false,
      },
      select: ADMIN_SELECT,
    });

    if (!existing) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Client logo not found.',
      });
    }

    // Upload the replacement image before changing the database.
    const newKey = image
      ? await this.s3Service.uploadImage(image)
      : undefined;

    const data: {
      name?: string;
      imageKey?: string;
    } = {};

    if (dto.name !== undefined) {
      data.name = dto.name;
    }

    if (newKey) {
      data.imageKey = newKey;
    }

    let updated: ClientLogoRow;

    try {
      updated = await this.prisma.clientLogo.update({
        where: { id },
        data,
        select: ADMIN_SELECT,
      });
    } catch (error) {
      console.error('Prisma update failed:', error);

      // Clean up the replacement image if the database update fails.
      if (newKey) {
        try {
          await this.s3Service.deleteObject(newKey);
        } catch (cleanupError) {
          console.error(
            'Failed to clean up uploaded logo from S3:',
            cleanupError,
          );
        }
      }

      if ((error as { code?: string }).code === 'P2025') {
        throw new NotFoundException({
          error: 'not_found',
          message: 'Client logo not found.',
        });
      }

      throw new InternalServerErrorException(
        'Failed to update client logo',
      );
    }

    // Delete the old image only after the database update succeeds.
    if (newKey) {
      try {
        await this.s3Service.deleteObject(existing.imageKey);
      } catch (cleanupError) {
        console.error(
          'Failed to delete the old logo from S3:',
          cleanupError,
        );
      }
    }

    const updatedLogo = await this.toDto(updated);

    // Actor information is retained for future audit logging.
    void actor;

    return this.utilityService.createResponse(
      'success',
      'Client logo updated successfully',
      updatedLogo,
    );
  }

  /**
   * Soft-delete a client logo.
   * The database record and S3 image are retained.
   */
  async deleteLogo(id: string, actor: Actor) {
    try {
      const result = await this.prisma.clientLogo.updateMany({
        where: {
          id,
          isDeleted: false,
        },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      });

      if (result.count === 0) {
        throw new NotFoundException({
          error: 'not_found',
          message: 'Client logo not found.',
        });
      }

      const deletedLogo = await this.prisma.clientLogo.findUnique({
        where: { id },
        select: {
          id: true,
          isDeleted: true,
          deletedAt: true,
        },
      });

      if (!deletedLogo) {
        throw new NotFoundException({
          error: 'not_found',
          message: 'Client logo not found.',
        });
      }

      // Actor information is retained for future audit logging.
      void actor;

      return this.utilityService.createResponse(
        'success',
        'Client logo deleted successfully',
        deletedLogo,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      console.error('Prisma soft-delete failed:', error);

      throw new InternalServerErrorException(
        'Failed to delete client logo',
      );
    }
  }
}
