import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from 'src/database/prisma.service';
import {
  PaginationService,
  SortField,
} from 'src/shared/utils/pagination.service';
import { UtilityService } from 'src/shared/services/utility.service';
import { EmailService } from 'src/shared/email/email.service';

import {
  CreateLeadsDto,
  LeadsQueryDto,
  UpdateLeadsDto,
} from './dtos/leads.dto';

const LEADS_ORDER: SortField[] = [
  {
    field: 'receivedAt',
    direction: 'desc',
    type: 'date',
  },
  {
    field: 'id',
    direction: 'desc',
    type: 'string',
  },
];

const LEAD_LIST_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  company: true,
  service: true,
  phoneConsent: true,
  status: true,
  receivedAt: true,
} as const;

const LEAD_DETAILS_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  company: true,
  service: true,
  phoneConsent: true,
  phoneConsentAt: true,
  message: true,
  status: true,
  receivedAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class LeadsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly pagination: PaginationService,
    private readonly emailService: EmailService,
    private readonly utilityService: UtilityService,
  ) {}

  /**
   * Public: create a lead.
   *
   * The existing email notification is preserved.
   * An email failure does not roll back the successfully saved lead.
   */
  async createLeads(dto: CreateLeadsDto) {
    let created;

    try {
      created = await this.prismaService.lead.create({
        data: {
          name: dto.name.trim(),
          email: dto.email?.trim() || null,
          phone: dto.phone?.trim() || null,
          company: dto.company || null,
          service: dto.service,
          phoneConsent: dto.phoneConsent ?? false,
          phoneConsentAt: dto.phoneConsent ? new Date() : null,
          message: dto.message || null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          company: true,
          service: true,
          phoneConsent: true,
          phoneConsentAt: true,
          message: true,
          status: true,
          receivedAt: true,
        },
      });
    } catch (error) {
      console.error('Failed to create lead:', error);

      throw new InternalServerErrorException(
        'Failed to create lead',
      );
    }

    // Keep notification behaviour independent from lead creation.
    try {
      await this.emailService.sendLeadNotification(created);
    } catch (emailError) {
      console.error(
        'Lead saved, but notification email failed:',
        emailError,
      );
    }

    return this.utilityService.createResponse(
      'success',
      'Lead added successfully',
      { lead: created },
    );
  }

  /**
   * Admin: update only the lead status.
   *
   * Deleted leads cannot be updated.
   */
  async updateLeads(id: string, dto: UpdateLeadsDto) {
    try {
      const result = await this.prismaService.lead.updateMany({
        where: {
          id,
          isDeleted: false,
        },
        data: {
          status: dto.status,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException('Lead not found');
      }

      const updatedLead = await this.prismaService.lead.findFirst({
        where: {
          id,
          isDeleted: false,
        },
        select: LEAD_DETAILS_SELECT,
      });

      if (!updatedLead) {
        throw new NotFoundException('Lead not found');
      }

      return this.utilityService.createResponse(
        'success',
        'Lead updated successfully',
        { lead: updatedLead },
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      console.error('Failed to update lead:', error);

      throw new InternalServerErrorException(
        'Failed to update lead',
      );
    }
  }

  /**
   * Admin: list all non-deleted leads.
   *
   * Uses detailed pagination with total count and
   * forward/backward cursor support.
   */
  async getAllLeads(query: LeadsQueryDto) {
    const where = {
      isDeleted: false,
    };

    try {
      const result = await this.pagination.paginate({
        order: LEADS_ORDER,
        limit: query.limit ?? 20,
        cursor: query.cursor,
        direction: query.direction ?? 'next',

        where,

        count: () =>
          this.prismaService.lead.count({
            where,
          }),

        fetch: (args) =>
          this.prismaService.lead.findMany({
            ...args,
            select: LEAD_LIST_SELECT,
          }),

        map: (row) => row,
      });

      return this.utilityService.createResponse(
        'success',
        'Leads fetched successfully',
        result.items,
        result.pagination,
      );
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      console.error('Failed to fetch leads:', error);

      throw new InternalServerErrorException(
        'Failed to fetch leads',
      );
    }
  }

  /**
   * Admin: retrieve a single non-deleted lead.
   */
  async getLeadById(id: string) {
    try {
      const lead = await this.prismaService.lead.findFirst({
        where: {
          id,
          isDeleted: false,
        },
        select: LEAD_DETAILS_SELECT,
      });

      if (!lead) {
        throw new NotFoundException('Lead not found');
      }

      return this.utilityService.createResponse(
        'success',
        'Lead fetched successfully',
        { lead },
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      console.error('Failed to fetch lead:', error);

      throw new InternalServerErrorException(
        'Failed to fetch lead',
      );
    }
  }

  /**
   * Admin: soft-delete a lead.
   *
   * The database record is retained.
   */
  async deleteLead(id: string) {
    try {
      const deletedAt = new Date();

      const result = await this.prismaService.lead.updateMany({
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
        throw new NotFoundException('Lead not found');
      }

      return this.utilityService.createResponse(
        'success',
        'Lead deleted successfully',
        {
          id,
          isDeleted: true,
          deletedAt,
        },
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      console.error('Failed to delete lead:', error);

      throw new InternalServerErrorException(
        'Failed to delete lead',
      );
    }
  }
}