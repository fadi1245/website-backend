
import {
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
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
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

import { JobListingService } from './job-listing.service';

import { AdminRoute } from 'src/core/decorators/admin-route.decorator';
import { Public } from 'src/core/decorators/public.decorator';

import {
  CreateJobListingDto,
  JobListingDetailsResponseDto,
  JobListingDeleteResponseDto,
  JobListingListResponseDto,
  JobListingMutationResponseDto,
  JobListingQueryDto,
  UpdateJobListingDto,
} from './dtos/job-listing.dto';

@Controller()
export class JobListingController {
  constructor(
    private readonly jobListingService: JobListingService,
  ) {}

  // ======================================================
  // Public: get all active job listings
  // ======================================================

  @Public()
  @ApiTags('Public')
  @Get('job-listings/jobs')
  @ApiOperation({
    summary: 'Get all job listings',
    description:
      'Retrieve active job listings using bidirectional cursor pagination.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 20,
    description: 'Number of jobs to return (1–100).',
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    type: String,
    description: 'Signed cursor returned by the previous response.',
  })
  @ApiQuery({
    name: 'direction',
    required: false,
    enum: ['next', 'prev'],
    example: 'next',
    description: 'Pagination direction.',
  })
  @ApiOkResponse({
    description: 'Job listings retrieved successfully.',
    type: JobListingListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination query or cursor.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve job listings.',
  })
  async getAllJoblistingPublic(
    @Query() query: JobListingQueryDto,
  ) {
    return this.jobListingService.getallJobListing(query);
  }

  // ======================================================
  // Public: get a job listing by ID
  // ======================================================

  @Public()
  @ApiTags('Public')
  @Get('job-listings/:id')
  @ApiOperation({
    summary: 'Get job listing by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique job listing ID.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiOkResponse({
    description: 'Job listing retrieved successfully.',
    type: JobListingDetailsResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Job listing not found.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid job listing ID.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve job listing.',
  })
  async getJobListByIdPublic(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobListingService.getJobListingById(id);
  }

  // ======================================================
  // Admin: create a job listing
  // ======================================================

  @AdminRoute('Job Listing')
  @Post('admin/job-listing')
  @ApiOperation({
    summary: 'Create a job listing',
  })
  @ApiCreatedResponse({
    description: 'Job listing created successfully.',
    type: JobListingMutationResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid job listing details.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to create job listing.',
  })
  createJobListing(
    @Body() dto: CreateJobListingDto,
  ) {
    return this.jobListingService.createJobListing(dto);
  }

  // ======================================================
  // Admin: get all active job listings
  // IMPORTANT: Keep this static route BEFORE the :id route.
  // ======================================================

  @AdminRoute('Job Listing')
  @Get('admin/job-listings/jobs')
  @ApiOperation({
    summary: 'Get all job listings',
    description:
      'Retrieve active job listings using bidirectional cursor pagination.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 20,
    description: 'Number of jobs to return (1–100).',
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    type: String,
    description: 'Signed cursor returned by the previous response.',
  })
  @ApiQuery({
    name: 'direction',
    required: false,
    enum: ['next', 'prev'],
    example: 'next',
    description: 'Pagination direction.',
  })
  @ApiOkResponse({
    description: 'Job listings retrieved successfully.',
    type: JobListingListResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination query or cursor.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve job listings.',
  })
  async getAllJoblisting(
    @Query() query: JobListingQueryDto,
  ) {
    return this.jobListingService.getallJobListing(query);
  }

  // ======================================================
  // Admin: get a job listing by ID
  // Keep this dynamic route AFTER the static listing route.
  // ======================================================

  @AdminRoute('Job Listing')
  @Get('admin/job-listings/:id')
  @ApiOperation({
    summary: 'Get job listing by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique job listing ID.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiOkResponse({
    description: 'Job listing retrieved successfully.',
    type: JobListingDetailsResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Job listing not found.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid job listing ID.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve job listing.',
  })
  async getJobListById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobListingService.getJobListingById(id);
  }

  // ======================================================
  // Admin: update a job listing
  // ======================================================

  @AdminRoute('Job Listing')
  @Patch('admin/job-listing/:id')
  @ApiOperation({
    summary: 'Update a job listing',
    description:
      'Update all job listing fields. All fields are required in the request body.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique job listing ID.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiOkResponse({
    description: 'Job listing updated successfully.',
    type: JobListingMutationResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No active job listing with this ID.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid ID or job listing details.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to update job listing.',
  })
  updateJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobListingDto,
  ) {
    return this.jobListingService.updateJobListing(id, dto);
  }

  // ======================================================
  // Admin: soft-delete a job listing
  // ======================================================

  @AdminRoute('Job Listing')
  @Delete('admin/job-listing/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Soft-delete a job listing',
    description:
      'Marks the job listing as deleted without deleting its associated applications.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique job listing ID.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiOkResponse({
    description: 'Job listing deleted successfully.',
    type: JobListingDeleteResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No active job listing with this ID.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid job listing ID.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to delete job listing.',
  })
  async deleteJobListing(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.jobListingService.deleteJobListing(id);
  }
}
