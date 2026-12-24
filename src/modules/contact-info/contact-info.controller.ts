
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Ip,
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
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AdminRoute } from '../../core/decorators/admin-route.decorator';
import { CurrentAdmin } from '../../core/decorators/current-admin.decorator';
import { Public } from '../../core/decorators/public.decorator';
import type { AuthenticatedAdmin } from '../../core/interfaces/jwt-payload.interface';

import { ContactInfoService } from './contact-info.service';

import {
  ContactInfoDeleteResponseDto,
  ContactInfoListDto,
  ContactInfoMutationResponseDto,
  CreateContactInfoDto,
  PublicContactInfoListDto,
  UpdateContactInfoDto,
} from './dtos/contact-info.dto';

import { ContactInfoPaginationQueryDto } from './dtos/contact-info-pagination-query.dto';

@Controller()
export class ContactInfoController {
  constructor(
    private readonly contactInfoService: ContactInfoService,
  ) {}

  // Public: contact details displayed on the website.

  @Public()
  @ApiTags('Public')
  @Get('public/contact-info')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({
    summary: 'Get contact details displayed on the Contact Us page',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 100,
    description: 'Number of contact details to return (1–100).',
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
  @ApiOkResponse({ type: PublicContactInfoListDto })
  @ApiBadRequestResponse({
    description: 'Invalid pagination query or cursor',
  })
  listPublic(
    @Query() query: ContactInfoPaginationQueryDto,
  ) {
    return this.contactInfoService.getAllAdminContactInfo(query);
  }

  // Admin: list contact details.

  @AdminRoute('Contact info')
  @Get('admin/contact-info')
  @ApiOperation({
    summary: 'List active contact details in display order',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 100,
    description: 'Number of contact details to return (1–100).',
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
  @ApiOkResponse({ type: ContactInfoListDto })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination query or cursor',
  })
  getAllAdminContactInfo(
    @Query() query: ContactInfoPaginationQueryDto,
  ) {
    return this.contactInfoService.getAllAdminContactInfo(query);
  }

  // Admin: create a contact detail.

  @AdminRoute('Contact info')
  @Post('admin/contact-info')
  @ApiOperation({ summary: 'Add a contact detail' })
  @ApiCreatedResponse({
    type: ContactInfoMutationResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid contact information or email address',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiForbiddenResponse({
    description: 'Invalid origin or CSRF token',
  })
  createContactInfo(
    @Body() dto: CreateContactInfoDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Ip() ip: string,
  ) {
    return this.contactInfoService.createContactInfo(
      dto,
      { adminId: admin.id, ip },
    );
  }

  // Admin: update a contact detail.

  @AdminRoute('Contact info')
  @Patch('admin/contact-info/:id')
  @ApiOperation({
    summary: 'Update a contact detail',
    description: 'Send only the fields that need to be changed.',
  })
  @ApiOkResponse({
    type: ContactInfoMutationResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No active contact detail with this ID',
  })
  @ApiBadRequestResponse({
    description: 'Invalid ID, contact information or email address',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiForbiddenResponse({
    description: 'Invalid origin or CSRF token',
  })
  updateContactInfo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateContactInfoDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Ip() ip: string,
  ) {
    return this.contactInfoService.updateContactInfo(
      id,
      dto,
      { adminId: admin.id, ip },
    );
  }

  // Admin: soft-delete a contact detail.

  @AdminRoute('Contact info')
  @Delete('admin/contact-info/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Soft-delete a contact detail',
  })
  @ApiOkResponse({
    type: ContactInfoDeleteResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No active contact detail with this ID',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiForbiddenResponse({
    description: 'Invalid origin or CSRF token',
  })
  deleteContactInfo(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Ip() ip: string,
  ) {
    return this.contactInfoService.deleteContactInfo(
      id,
      { adminId: admin.id, ip },
    );
  }
}
