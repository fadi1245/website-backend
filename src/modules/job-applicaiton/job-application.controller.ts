import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { FileInterceptor } from '@nestjs/platform-express';

import { Public } from 'src/core/decorators/public.decorator';
import { AdminRoute } from 'src/core/decorators/admin-route.decorator';
import { applicationUploadOptions } from 'src/modules/job-applicaiton/utils/application-upload.config';

import { JobApplicationService } from './job-application.service';

import {
  ApplicationQueryDto,
  ApplicationDetailsResponseDto,
  ApplicationListResponseDto,
  CreateApplicationDto,
  CreateApplicationResponseDto,
  CvDownloadResponseDto,
  DeleteApplicationResponseDto,
  UpdateApplicationStatusDto,
  UpdateApplicationStatusResponseDto,
} from './dtos/job-application.dto';

@ApiTags('Job Applications')
@Controller()
export class JobApplicationController {
  constructor(
    private readonly applicationService: JobApplicationService,
  ) {}

  /**
   * Public: submit a job application.
   */
  @Public()
  @Post('job-applications')
  @UseInterceptors(FileInterceptor('cv', applicationUploadOptions))
  @ApiOperation({
    summary: 'Submit job application',
    description:
      'Allows a candidate to submit an application for an available job listing. Applicant details and CV are submitted using multipart/form-data. Applicants cannot edit their submissions after creation.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Applicant details and CV document.',
    schema: {
      type: 'object',
      properties: {
        jobId: {
          type: 'string',
          format: 'uuid',
          description: 'ID of the job listing.',
        },
        name: {
          type: 'string',
          maxLength: 150,
        },
        email: {
          type: 'string',
          format: 'email',
          maxLength: 254,
        },
        phone: {
          type: 'string',
          maxLength: 20,
        },
        coverNote: {
          type: 'string',
          maxLength: 3000,
        },
        cv: {
          type: 'string',
          format: 'binary',
          description: 'Applicant CV in PDF format. Maximum size 5 MB.',
        },
      },
      required: ['jobId', 'name', 'email', 'phone', 'cv'],
    },
  })
  @ApiCreatedResponse({
    description: 'Application submitted successfully.',
    type: CreateApplicationResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Missing CV, invalid applicant details, invalid PDF, file size exceeded, or applications are closed.',
  })
  @ApiNotFoundResponse({
    description: 'Job listing was not found or has been deleted.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Application submission failed.',
  })
  async createJobApplication(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateApplicationDto,
  ) {
    if (!file) {
      throw new BadRequestException('No CV file received');
    }

    return this.applicationService.createJobApplication(file, dto);
  }

  /**
   * Admin: list applications.
   */
  @AdminRoute('Job Applications')
  @Get('admin/job-applications')
  @ApiOperation({
    summary: 'Get all job applications',
    description:
      'Retrieves non-deleted applications using cursor-based pagination. Results include the current application status. An optional status query parameter can filter the results.',
  })
  @ApiOkResponse({
    description: 'Applications retrieved successfully.',
    type: ApplicationListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination or status query.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve applications.',
  })
  async getAllJobApplications(
    @Query() query: ApplicationQueryDto,
  ) {
    return this.applicationService.getAllJobApplications(query);
  }

  /**
   * Admin: retrieve application details.
   */
  @AdminRoute('Job Applications')
  @Get('admin/job-applications/:id')
  @ApiOperation({
    summary: 'Get job application by ID',
    description:
      'Retrieves an active application using its UUID. Deleted applications cannot be accessed.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique UUID of the job application.',
  })
  @ApiOkResponse({
    description: 'Application retrieved successfully.',
    type: ApplicationDetailsResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Application was not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve application.',
  })
  async getJobApplicationById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applicationService.getJobApplicationById(id);
  }

  /**
   * Admin: generate CV download URL.
   */
  @AdminRoute('Job Applications')
  @Get('admin/job-applications/:id/cv')
  @ApiOperation({
    summary: 'Generate application CV download URL',
    description:
      'Generates a temporary signed URL for downloading the applicant CV. The application must not be deleted.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique UUID of the job application.',
  })
  @ApiOkResponse({
    description: 'CV download URL generated successfully.',
    type: CvDownloadResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Application was not found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to generate the CV download URL.',
  })
  async downloadJobApplicationCv(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applicationService.getJobApplicationCvDownloadUrl(id);
  }

  /**
   * Admin: update only the application status.
   */
  @AdminRoute('Job Applications')
  @Patch('admin/job-applications/:id/status')
  @ApiOperation({
    summary: 'Update job application status',
    description:
      'Updates only the status of an application. Allowed values are pending, contacted, rejected and onboarded. Applicant details and CV information cannot be changed.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique UUID of the job application.',
  })
  @ApiBody({
    type: UpdateApplicationStatusDto,
  })
  @ApiOkResponse({
    description: 'Application status updated successfully.',
    type: UpdateApplicationStatusResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'The supplied status is invalid.',
  })
  @ApiNotFoundResponse({
    description: 'Application was not found or has been deleted.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to update application status.',
  })
  async updateJobApplicationStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.applicationService.updateJobApplicationStatus(id, dto);
  }

  /**
   * Admin: soft-delete an application.
   */
  @AdminRoute('Job Applications')
  @Delete('admin/job-applications/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete job application',
    description:
      'Soft-deletes an application. The application record and private CV remain stored, but the application is excluded from normal admin access.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique UUID of the job application.',
  })
  @ApiOkResponse({
    description: 'Application soft-deleted successfully.',
    type: DeleteApplicationResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Application was not found or has already been deleted.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to delete application.',
  })
  async deleteJobApplication(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.applicationService.deleteJobApplication(id);
  }
}