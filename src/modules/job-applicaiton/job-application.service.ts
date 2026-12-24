import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from 'src/database/prisma.service';

import {
  ApplicationQueryDto,
  CreateApplicationDto,
  UpdateApplicationStatusDto,
} from './dtos/job-application.dto';
import {
  PaginationService,
  type SortField,
} from 'src/shared/utils/pagination.service';
import { S3Service } from 'src/shared/utils/S3.service';
import { UtilityService } from 'src/shared/services/utility.service';

const APPLICATIONS_ORDER: SortField[] = [
  {
    field: 'appliedAt',
    direction: 'desc',
    type: 'date',
  },
  {
    field: 'id',
    direction: 'desc',
    type: 'string',
  },
];

const CREATED_APPLICATION_SELECT = {
  id: true,
  jobId: true,
  jobTitle: true,
  name: true,
  email: true,
  phone: true,
  coverNote: true,
  cvFileName: true,
  cvContentType: true,
  cvSizeBytes: true,
  status: true,
  appliedAt: true,
} satisfies Prisma.ApplicationSelect;

const APPLICATION_DETAILS_SELECT = {
  id: true,
  jobTitle: true,
  name: true,
  email: true,
  phone: true,
  coverNote: true,
  status: true,
  appliedAt: true,
} satisfies Prisma.ApplicationSelect;

const APPLICATION_LIST_SELECT = {
  id: true,
  name: true,
  jobTitle: true,
  phone: true,
  appliedAt: true,
  status: true,
} satisfies Prisma.ApplicationSelect;


@Injectable()
export class JobApplicationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pagination: PaginationService,
    private readonly s3Service: S3Service,
    private readonly utilityService: UtilityService,
  ) {}

  /**
   * Public application submission.
   *
   * Applicants can submit an application but cannot modify it afterwards.
   * The initial status is provided by the Prisma default: pending.
   */
  async createApplication(
    file: Express.Multer.File,
    dto: CreateApplicationDto,
  ) {
    if (!file) {
      throw new BadRequestException('No CV file received');
    }

    // A new application can only be submitted for an existing,
    // non-deleted job listing that is currently open.
    const job = await this.prisma.job.findFirst({
      where: {
        id: dto.jobId,
        isDeleted: false,
      },
      select: {
        id: true,
        title: true,
        status: true,
      },
    });

    if (!job) {
      throw new NotFoundException('Job listing not found');
    }

    if (job.status !== 'open') {
      throw new BadRequestException(
        'Applications are closed for this job listing',
      );
    }

    // Upload the CV to private S3 storage.
    const uploadedCv = await this.s3Service.uploadApplicationCv(file);


    try {
      const application = await this.prisma.application.create({
        data: {
          jobId: job.id,
          jobTitle: job.title,
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          coverNote: dto.coverNote ?? '',
          cvKey: uploadedCv.cvKey,
          cvFileName: file.originalname,
          cvContentType: file.mimetype,
          cvSizeBytes: file.size,
        },
        select: CREATED_APPLICATION_SELECT,
      });

      return this.utilityService.createResponse(
        'success',
        'Application submitted successfully',
        { application },
      );
    } catch (error) {
      console.error('Application creation failed:', error);

      // Avoid leaving an orphaned CV if the database insert fails.
      try {
        await this.s3Service.deleteObject(uploadedCv.cvKey);
      } catch (cleanupError) {
        console.error(
          'Failed to clean up application CV from S3:',
          cleanupError,
        );
      }

      throw new InternalServerErrorException(
        'Failed to submit application',
      );
    }
  }

  /**
   * Admin: retrieve an active application.
   */
  async getApplicationById(id: string) {
    const application = await this.prisma.application.findFirst({
      where: {
        id,
        isDeleted: false,
      },
      select: APPLICATION_DETAILS_SELECT,
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return this.utilityService.createResponse(
      'success',
      'Application fetched successfully',
      { application },
    );
  }

  /**
   * Admin: generate a temporary S3 URL for an active application's CV.
   */
  async getApplicationCvDownloadUrl(id: string) {
    const application = await this.prisma.application.findFirst({
      where: {
        id,
        isDeleted: false,
      },
      select: {
        cvKey: true,
        cvFileName: true,
      },
    });
  
    if (!application) {
      throw new NotFoundException('Application not found');
    }
  
    const cvDownloadUrl = await this.s3Service.getApplicationCvUrl(
      application.cvKey,
      application.cvFileName,
    );
  
    return this.utilityService.createResponse(
      'success',
      'CV download URL generated successfully',
      { cvDownloadUrl },
    );
  }

  /**
   * Admin: retrieve applications using cursor-based pagination.
   *
   * Deleted applications are excluded.
   * An optional status query parameter filters the results.
   */
  async getAllApplications(query: ApplicationQueryDto) {
    const where: Prisma.ApplicationWhereInput = {
      isDeleted: false,
      ...(query.status !== undefined && {
        status: query.status,
      }),
    };

    const result = await this.pagination.paginate({
      order: APPLICATIONS_ORDER,
      limit: query.limit ?? 20,
      cursor: query.cursor,
      direction: query.direction ?? 'next',

      where,

      count: () =>
        this.prisma.application.count({
          where,
        }),

      fetch: (args) =>
        this.prisma.application.findMany({
          ...args,
          select: APPLICATION_LIST_SELECT,
        }),

      map: (application) => application,
    });

    return this.utilityService.createResponse(
      'success',
      'Applications fetched successfully',
      result.items,
      result.pagination,
    );
  }

  /**
   * Admin: update only the application status.
   *
   * Applicant information, CV metadata and uploaded files
   * cannot be modified through this operation.
   */
  async updateApplicationStatus(
    id: string,
    dto: UpdateApplicationStatusDto,
  ) {
    const result = await this.prisma.application.updateMany({
      where: {
        id,
        isDeleted: false,
      },
      data: {
        status: dto.status,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Application not found');
    }

    const application = await this.prisma.application.findFirst({
      where: {
        id,
        isDeleted: false,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return this.utilityService.createResponse(
      'success',
      'Application status updated successfully',
      { application },
    );
  }

  /**
   * Admin: soft-delete an application.
   *
   * The application record and CV in S3 are retained.
   * The application is excluded from normal list/detail/CV access.
   */
  async deleteApplication(id: string) {
    const deletedAt = new Date();

    const result = await this.prisma.application.updateMany({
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
      throw new NotFoundException('Application not found');
    }

    return this.utilityService.createResponse(
      'success',
      'Application deleted successfully',
      {
        id,
        isDeleted: true,
        deletedAt,
      },
    );
  }
}