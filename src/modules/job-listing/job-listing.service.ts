
import {
    BadRequestException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
  } from '@nestjs/common';
  
  import { PrismaService } from 'src/database/prisma.service';
  import { PaginationService, SortField } from 'src/shared/utils/pagination.service';
  import { UtilityService } from 'src/shared/services/utility.service';
  
  import {
    CreateJobListingDto,
    JobListingQueryDto,
    UpdateJobListingDto,
  } from './dtos/job-listing.dto';
  
  // Preserve the existing Thijar sorting order.
  
  const JOBS_ORDER: SortField[] = [
    { field: 'createdAt', direction: 'asc', type: 'date' },
    { field: 'id', direction: 'asc', type: 'string' },
  ];
  
  const JOB_SELECT = {
    id: true,
    title: true,
    location: true,
    employmentType: true,
    experience: true,
    description: true,
    status: true,
  } as const;
  
  const JOB_MUTATION_SELECT = {
    ...JOB_SELECT,
    createdAt: true,
  } as const;
  
  const JOB_DETAILS_SELECT = {
    ...JOB_MUTATION_SELECT,
    updatedAt: true,
  } as const;
  
  @Injectable()
  export class JobListingService {
    constructor(
      private readonly prismaService: PrismaService,
      private readonly pagination: PaginationService,
      private readonly utilityService: UtilityService,
    ) {}
  
    /**
     * Create a job listing.
     */
    async createJobListing(dto: CreateJobListingDto) {
      try {
        const created = await this.prismaService.job.create({
          data: {
            title: dto.title,
            location: dto.location,
            employmentType: dto.employmentType,
            experience: dto.experience,
            description: dto.description,
            status: dto.status,
          },
          select: JOB_MUTATION_SELECT,
        });
  
        return this.utilityService.createResponse(
          'success',
          'Job added successfully',
          created,
        );
      } catch (error) {
        console.error('Failed to create job listing:', error);
  
        throw new InternalServerErrorException(
          'Failed to create job listing',
        );
      }
    }
  
    /**
     * Update an active job listing.
     */
    async updateJobListing(
      id: string,
      dto: UpdateJobListingDto,
    ) {
      try {
        const existing = await this.prismaService.job.findFirst({
          where: {
            id,
            isDeleted: false,
          },
          select: {
            id: true,
          },
        });
  
        if (!existing) {
          throw new NotFoundException({
            error: 'not_found',
            message: 'Job not found.',
          });
        }
  
        const updatedJob = await this.prismaService.job.update({
          where: {
            id,
          },
          data: {
            title: dto.title,
            location: dto.location,
            employmentType: dto.employmentType,
            experience: dto.experience,
            description: dto.description,
            status: dto.status,
          },
          select: JOB_MUTATION_SELECT,
        });
  
        return this.utilityService.createResponse(
          'success',
          'Job listing updated successfully',
          updatedJob,
        );
      } catch (error) {
        if (error instanceof NotFoundException) {
          throw error;
        }
  
        console.error('Failed to update job listing:', error);
  
        throw new InternalServerErrorException(
          'Failed to update job listing',
        );
      }
    }
  
    /**
     * Get active jobs with bidirectional cursor pagination.
     * Used by both public and admin listing endpoints.
     */
    async getallJob(query: JobListingQueryDto) {
      try {
        const activeFilter = {
          isDeleted: false,
        };
  
        const result = await this.pagination.paginate({
          order: JOBS_ORDER,
          limit: query.limit ?? 20,
          cursor: query.cursor,
          direction: query.direction ?? 'next',
  
          where: activeFilter,
  
          count: () =>
            this.prismaService.job.count({
              where: activeFilter,
            }),
  
          fetch: (args) =>
            this.prismaService.job.findMany({
              ...args,
              select: {
                ...JOB_SELECT,
                createdAt: true,
              },
            }),
  
          map: (row) => {
            const { createdAt, ...job } = row;
            return job;
          },
        });
  
        return this.utilityService.createResponse(
          'success',
          'Job listings fetched successfully',
          result.items,
          result.pagination,
        );
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }
  
        console.error('Failed to fetch job listings:', error);
  
        throw new InternalServerErrorException(
          'Failed to fetch job listings',
        );
      }
    }
  
    /**
     * Soft-delete a job listing.
     * Application records and their relationships are retained.
     */
    async deleteJobListing(id: string) {
      try {
        const result = await this.prismaService.job.updateMany({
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
            message: 'Job not found.',
          });
        }
  
        const deletedJob = await this.prismaService.job.findUnique({
          where: { id },
          select: {
            id: true,
            isDeleted: true,
            deletedAt: true,
          },
        });
  
        if (!deletedJob) {
          throw new NotFoundException({
            error: 'not_found',
            message: 'Job not found.',
          });
        }
  
        return this.utilityService.createResponse(
          'success',
          'Job listing deleted successfully',
          deletedJob,
        );
      } catch (error) {
        if (error instanceof NotFoundException) {
          throw error;
        }
  
        console.error('Failed to delete job listing:', error);
  
        throw new InternalServerErrorException(
          'Failed to delete job listing',
        );
      }
    }
  
    /**
     * Get one active job listing by ID.
     */
    async getById(id: string) {
      try {
        const job = await this.prismaService.job.findFirst({
          where: {
            id,
            isDeleted: false,
          },
          select: JOB_DETAILS_SELECT,
        });
  
        if (!job) {
          throw new NotFoundException({
            error: 'not_found',
            message: 'Job not found.',
          });
        }
  
        return this.utilityService.createResponse(
          'success',
          'Job listing fetched successfully',
          job,
        );
      } catch (error) {
        if (error instanceof NotFoundException) {
          throw error;
        }
  
        console.error('Failed to fetch job listing:', error);
  
        throw new InternalServerErrorException(
          'Failed to fetch job listing',
        );
      }
    }
  }
  