
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isEmail } from 'class-validator';

import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../../shared/utils/audit.service';
import {
  PaginationService,
  SortField,
} from '../../shared/utils/pagination.service';
import { UtilityService } from '../../shared/services/utility.service';

import {
  ContactInfoResponseDto,
  ContactKindValue,
  CreateContactInfoDto,
  PublicContactInfoResponseDto,
  UpdateContactInfoDto,
} from './dtos/contact-info.dto';

import { ContactInfoPaginationQueryDto } from './dtos/contact-info-pagination-query.dto';

/** Who made the change, for the audit log. */
export interface Actor {
  adminId: string;
  ip?: string;
}

const CONTACT_ORDER: SortField[] = [
  { field: 'sortOrder', direction: 'asc', type: 'number' },
  { field: 'createdAt', direction: 'asc', type: 'date' },
  { field: 'id', direction: 'asc', type: 'string' },
];

const ADMIN_SELECT = {
  id: true,
  kind: true,
  label: true,
  value: true,
  sortOrder: true,
} as const;

const LIST_SELECT = {
  ...ADMIN_SELECT,
  createdAt: true,
} as const;

const toAdmin = (
  row: ContactInfoResponseDto,
): ContactInfoResponseDto => ({
  id: row.id,
  kind: row.kind,
  label: row.label,
  value: row.value,
  sortOrder: row.sortOrder,
});

const toPublic = (
  row: ContactInfoResponseDto,
): PublicContactInfoResponseDto => ({
  id: row.id,
  kind: row.kind,
  label: row.label,
  value: row.value,
});

const DEFAULT_LIMIT = 100;

@Injectable()
export class ContactInfoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pagination: PaginationService,
    private readonly audit: AuditService,
    private readonly utilityService: UtilityService,
  ) {}

  /**
   * Admin listing with pagination.
   */
  async list(query: ContactInfoPaginationQueryDto) {
    const activeFilter = { isDeleted: false };

    const result = await this.pagination.paginate({
      order: CONTACT_ORDER,
      limit: query.limit ?? DEFAULT_LIMIT,
      cursor: query.cursor,
      direction: query.direction ?? 'next',
      where: activeFilter,
      count: () =>
        this.prisma.contactInfo.count({
          where: activeFilter,
        }),
      fetch: (args) =>
        this.prisma.contactInfo.findMany({
          ...args,
          select: LIST_SELECT,
        }),
      map: toAdmin,
    });

    return this.utilityService.createResponse(
      'success',
      'Contact information fetched successfully',
      result.items,
      result.pagination,
    );
  }

  /**
   * Public listing.
   * Excludes internal sortOrder information.
   */
  async listPublic(query: ContactInfoPaginationQueryDto) {
    const activeFilter = { isDeleted: false };

    const result = await this.pagination.paginate({
      order: CONTACT_ORDER,
      limit: query.limit ?? DEFAULT_LIMIT,
      cursor: query.cursor,
      direction: query.direction ?? 'next',
      where: activeFilter,
      count: () =>
        this.prisma.contactInfo.count({
          where: activeFilter,
        }),
      fetch: (args) =>
        this.prisma.contactInfo.findMany({
          ...args,
          select: LIST_SELECT,
        }),
      map: toPublic,
    });

    return this.utilityService.createResponse(
      'success',
      'Contact information fetched successfully',
      result.items,
      result.pagination,
    );
  }

  /**
   * Create contact information.
   */
  async create(
    dto: CreateContactInfoDto,
    actor: Actor,
  ) {
    this.assertValueMatchesKind(dto.kind, dto.value);

    const created = await this.prisma.contactInfo.create({
      data: {
        kind: dto.kind,
        label: dto.label,
        value: dto.value,
      },
      select: ADMIN_SELECT,
    });

    await this.audit.log({
      adminUserId: actor.adminId,
      action: 'contact_info.create',
      entityType: 'contact_info',
      entityId: created.id,
      metadata: {
        kind: created.kind,
        label: created.label,
      },
      ipAddress: actor.ip,
    });

    return this.utilityService.createResponse(
      'success',
      'Contact detail created successfully',
      created,
    );
  }

  /**
   * Update contact information.
   */
  async update(
    id: string,
    dto: UpdateContactInfoDto,
    actor: Actor,
  ) {
    const existing = await this.findOrThrow(id);

    const data: Partial<
      Pick<CreateContactInfoDto, 'kind' | 'label' | 'value'>
    > = {};

    if (dto.kind !== undefined) data.kind = dto.kind;
    if (dto.label !== undefined) data.label = dto.label;
    if (dto.value !== undefined) data.value = dto.value;

    if (Object.keys(data).length === 0) {
      return this.utilityService.createResponse(
        'success',
        'No contact information changes supplied',
        existing,
      );
    }

    this.assertValueMatchesKind(
      data.kind ?? existing.kind,
      data.value ?? existing.value,
    );

    const updated = await this.prisma.contactInfo.update({
      where: { id },
      data,
      select: ADMIN_SELECT,
    });

    await this.audit.log({
      adminUserId: actor.adminId,
      action: 'contact_info.update',
      entityType: 'contact_info',
      entityId: id,
      metadata: {
        kind: updated.kind,
        label: updated.label,
      },
      ipAddress: actor.ip,
    });

    return this.utilityService.createResponse(
      'success',
      'Contact detail updated successfully',
      updated,
    );
  }

  /**
   * Soft-delete contact information.
   */
  async remove(id: string, actor: Actor) {
    const existing = await this.findOrThrow(id);

    const deletedAt = new Date();

    const result = await this.prisma.contactInfo.updateMany({
      where: {
        id,
        isDeleted: false,
      },
      data: {
        isDeleted: true,
        deletedAt,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Contact detail not found.',
      });
    }

    const deleted = await this.prisma.contactInfo.findUnique({
      where: { id },
      select: {
        id: true,
        isDeleted: true,
        deletedAt: true,
      },
    });

    if (!deleted) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Contact detail not found.',
      });
    }

    await this.audit.log({
      adminUserId: actor.adminId,
      action: 'contact_info.delete',
      entityType: 'contact_info',
      entityId: id,
      metadata: {
        kind: existing.kind,
        label: existing.label,
      },
      ipAddress: actor.ip,
    });

    return this.utilityService.createResponse(
      'success',
      'Contact detail deleted successfully',
      deleted,
    );
  }

  /**
   * Find an active contact record or throw 404.
   */
  private async findOrThrow(
    id: string,
  ): Promise<ContactInfoResponseDto> {
    const item = await this.prisma.contactInfo.findFirst({
      where: {
        id,
        isDeleted: false,
      },
      select: ADMIN_SELECT,
    });

    if (!item) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Contact detail not found.',
      });
    }

    return item;
  }

  /**
   * Validate email entries.
   */
  private assertValueMatchesKind(
    kind: ContactKindValue,
    value: string,
  ) {
    if (kind === 'email' && !isEmail(value)) {
      throw new BadRequestException({
        error: 'validation_failed',
        message: 'Please check the highlighted fields.',
        fieldErrors: {
          value: 'Enter a valid email address',
        },
      });
    }
  }
}
