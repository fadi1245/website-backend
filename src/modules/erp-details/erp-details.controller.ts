
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Redirect,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { FileInterceptor } from '@nestjs/platform-express';
import { unlink } from 'fs/promises';

import { AdminRoute } from '../../core/decorators/admin-route.decorator';
import { Public } from '../../core/decorators/public.decorator';

import { installerUploadOptions } from '../../shared/utils/installer-upload.config';

import { ErpDetailsService } from './erp-details.service';

import {
  CreateWebDto,
  DeleteInstallerResponseDto,
  GetInstallerResponseDto,
  GetWebLinkResponseDto,
  SaveWebLinkResponseDto,
  UpdateInstallerDto,
  UpdateInstallerResponseDto,
  UploadInstallerDto,
  UploadInstallerResponseDto,
} from './dtos/erp-details.dto';

@ApiTags('ERP Details')
@Controller()
export class ErpDetailsController {
  constructor(
    private readonly erpDetailsService: ErpDetailsService,
  ) {}

  // ======================================================
  // Admin: upload installer
  // ======================================================

  @AdminRoute('ERP Details')
  @Post('admin/erp-downloads/installer/upload')
  @UseInterceptors(
    FileInterceptor('file', installerUploadOptions),
  )
  @ApiOperation({
    summary: 'Upload ERP installer',
    description:
      'Uploads a new ERP installer executable to S3 and saves its version and file metadata in the database. Only one installer can exist at a time. Delete the current installer before uploading a replacement.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'ERP installer version and executable file.',
    schema: {
      type: 'object',
      properties: {
        version: {
          type: 'string',
          example: '2.4.1',
          description: 'Version number of the ERP installer.',
        },
        file: {
          type: 'string',
          format: 'binary',
          description:
            'ERP installer executable (.exe), maximum size 500 MB.',
        },
      },
      required: ['version', 'file'],
    },
  })
  @ApiCreatedResponse({
    description: 'ERP installer uploaded successfully.',
    type: UploadInstallerResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Missing file, invalid version, or invalid installer.',
  })
  @ApiConflictResponse({
    description:
      'An installer already exists. Delete it before uploading a replacement.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required or the token is invalid.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected S3 or database error.',
  })
  async uploadInstaller(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadInstallerDto,
  ) {
    if (!file) {
      throw new BadRequestException('No installer file received');
    }

    try {
      return await this.erpDetailsService.uploadInstaller(file, dto);
    } finally {
      await unlink(file.path).catch(() => undefined);
    }
  }

  // ======================================================
  // Admin: get current installer
  // ======================================================

  @AdminRoute('ERP Details')
  @Get('admin/erp-downloads/installer')
  @ApiOperation({
    summary: 'Get current ERP installer',
    description:
      'Retrieves the currently uploaded installer. The installer property is null when no installer exists.',
  })
  @ApiOkResponse({
    description: 'Installer details retrieved successfully.',
    type: GetInstallerResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected server error.',
  })
  async getInstaller() {
    return this.erpDetailsService.getInstaller();
  }

  // ======================================================
  // Admin: delete current installer
  // ======================================================

  @AdminRoute('ERP Details')
  @Delete('admin/erp-downloads/installer')
  @ApiOperation({
    summary: 'Delete current ERP installer',
    description:
      'Deletes the current installer database record and its S3 executable. A replacement can be uploaded after deletion.',
  })
  @ApiOkResponse({
    description: 'Installer deleted successfully.',
    type: DeleteInstallerResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No installer release was found.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'S3 or database deletion failed.',
  })
  async deleteInstaller() {
    return this.erpDetailsService.deleteInstaller();
  }

  // ======================================================
  // Admin: update installer version
  // ======================================================

  @AdminRoute('ERP Details')
  @Patch('admin/erp-downloads/installer/:id')
  @ApiOperation({
    summary: 'Update ERP installer version',
    description:
      'Updates only the version field. The executable file and its associated metadata remain unchanged.',
  })
  @ApiParam({
    name: 'id',
    description: 'Unique ID of the installer release.',
    example: 'd7b27d92-e744-44dc-ac16-445a5bb67ef9',
  })
  @ApiBody({
    type: UpdateInstallerDto,
  })
  @ApiOkResponse({
    description: 'Installer version updated successfully.',
    type: UpdateInstallerResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Installer with the supplied ID was not found.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid installer ID or request body.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected server error.',
  })
  async updateInstaller(
    @Param('id') id: string,
    @Body() dto: UpdateInstallerDto,
  ) {
    return this.erpDetailsService.updateInstaller(id, dto);
  }

  // ======================================================
  // Public: download installer
  // ======================================================

  @Public()
  @Get('erp-downloads/installer/download')
  @Redirect()
  @ApiOperation({
    summary: 'Download ERP installer',
    description:
      'Generates a temporary signed S3 URL and redirects the visitor to download the current installer. No authentication is required.',
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to the temporary installer download URL.',
  })
  @ApiNotFoundResponse({
    description: 'No ERP installer is currently available.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Could not generate the installer download URL.',
  })
  async downloadInstaller() {
    const url =
      await this.erpDetailsService.getInstallerDownloadUrl();

    return {
      url,
      statusCode: 302,
    };
  }

  // ======================================================
  // Admin: save website link
  // ======================================================

  @AdminRoute('ERP Details')
  @Put('admin/web-link')
  @ApiOperation({
    summary: 'Save website link',
    description:
      'Creates the website link if it does not exist, or updates the existing link.',
  })
  @ApiBody({
    type: CreateWebDto,
  })
  @ApiOkResponse({
    description: 'Website link saved successfully.',
    type: SaveWebLinkResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid website URL.',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication is required.',
  })
  @ApiForbiddenResponse({
    description: 'Invalid request origin or CSRF token.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Failed to save website link.',
  })
  async createWebLink(
    @Body() dto: CreateWebDto,
  ) {
    return this.erpDetailsService.createWebLink(dto);
  }

  // ======================================================
  // Admin: get website link
  // ======================================================

  @AdminRoute('ERP Details')
  @Get('admin/web-link')
  @ApiOperation({
    summary: 'Get website link',
    description: 'Retrieve the currently configured website link.',
  })
  @ApiOkResponse({
    description: 'Website link retrieved successfully.',
    type: GetWebLinkResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required or invalid token.',
  })
  @ApiNotFoundResponse({
    description: 'Website link not found.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected server error.',
  })
  async getWebLink() {
    return this.erpDetailsService.getWebLink();
  }

  // ======================================================
  // Public: get website link
  // ======================================================

  @Public()
  @Get('web-link')
  @ApiTags('Public')
  @ApiOperation({
    summary: 'Get public website link',
    description:
      'Retrieve the configured website link for public website visitors.',
  })
  @ApiOkResponse({
    description: 'Website link retrieved successfully.',
    type: GetWebLinkResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Website link not found.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected server error.',
  })
  async getPublicWebLink() {
    return this.erpDetailsService.getWebLink();
  }
}
