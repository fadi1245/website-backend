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

import { LeadsService } from './leads.service';
import { Public } from 'src/core/decorators/public.decorator';
import { AdminRoute } from 'src/core/decorators/admin-route.decorator';

import {
  CreateLeadsDto,
  CreateLeadsResponseDto,
  DeleteLeadResponseDto,
  LeadDetailsResponseDto,
  LeadsListResponseDto,
  LeadsQueryDto,
  UpdateLeadsDto,
  UpdateLeadsResponseDto,
} from './dtos/leads.dto';

@ApiTags('Leads')
@Controller()
export class LeadsController {
  constructor(
    private readonly leadsService: LeadsService,
  ) {}

  /**
   * Public: submit a lead.
   */
  @Public()
  @Post('leads')
  @ApiOperation({
    summary: 'Submit a lead',
    description:
      'Allows a visitor to submit an enquiry through the public website. A notification email is attempted after the lead is saved.',
  })
  @ApiBody({
    type: CreateLeadsDto,
    description: 'Customer enquiry details.',
  })
  @ApiCreatedResponse({
    type: CreateLeadsResponseDto,
    description: 'Lead submitted successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid lead details.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Lead submission failed because of an unexpected server error.',
  })
  async addLeadPublic(
    @Body() dto: CreateLeadsDto,
  ) {
    return this.leadsService.createLeads(dto);
  }

  /**
   * Admin: update lead status.
   */
  @AdminRoute('leads:update')
  @Patch('admin/leads/:id')
  @ApiOperation({
    summary: 'Update lead status',
    description:
      'Allows an admin to update the status of an existing, non-deleted lead. Only the status can be modified.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the lead to update.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiBody({
    type: UpdateLeadsDto,
    description: 'Updated lead status.',
  })
  @ApiOkResponse({
    type: UpdateLeadsResponseDto,
    description: 'Lead status updated successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid lead ID or status value.',
  })
  @ApiNotFoundResponse({
    description: 'Lead was not found or has been deleted.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Lead update failed because of an unexpected server error.',
  })
  async updateLeads(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadsDto,
  ) {
    return this.leadsService.updateLeads(id, dto);
  }

  /**
   * Admin: list leads.
   */
  @AdminRoute('leads:view')
  @Get('admin/leads')
  @ApiOperation({
    summary: 'Get all leads',
    description:
      'Retrieves non-deleted customer leads with cursor-based pagination. Leads are ordered by received date, newest first.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 20,
    description: 'Number of leads per request. Defaults to 20.',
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
    type: LeadsListResponseDto,
    description: 'Leads retrieved successfully.',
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
    description: 'Failed to retrieve leads.',
  })
  async getAllLeads(
    @Query() query: LeadsQueryDto,
  ) {
    return this.leadsService.getAllLeads(query);
  }

  /**
   * Admin: retrieve lead details.
   */
  @AdminRoute('leads:view')
  @Get('admin/leads/:id')
  @ApiOperation({
    summary: 'Get lead by ID',
    description:
      'Retrieves complete details of a specific non-deleted customer lead.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the lead.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiOkResponse({
    type: LeadDetailsResponseDto,
    description: 'Lead details retrieved successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid lead ID. A valid UUID is required.',
  })
  @ApiNotFoundResponse({
    description: 'Lead was not found or has been deleted.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to retrieve lead.',
  })
  async getLeadById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leadsService.getLeadById(id);
  }

  /**
   * Admin: soft-delete a lead.
   */
  @AdminRoute('leads:delete')
  @Delete('admin/leads/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete lead',
    description:
      'Soft-deletes a customer lead. The database record is retained, but the lead is excluded from normal admin access.',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the lead to delete.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiOkResponse({
    type: DeleteLeadResponseDto,
    description: 'Lead soft-deleted successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid lead ID. A valid UUID is required.',
  })
  @ApiNotFoundResponse({
    description: 'Lead was not found or has already been deleted.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'The authenticated user does not have permission.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to delete lead.',
  })
  async deleteLead(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leadsService.deleteLead(id);
  }
}