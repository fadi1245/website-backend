
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Ip,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { ClientLogosService } from './client-logos.service';

import {
  ClientLogoDeleteResponseDto,
  ClientLogoMutationResponseDto,
  ClientLogosListDto,
  CreateClientLogosDto,
  UpdateClientLogosDto,
} from './dtos/client-logos.dto';

import { ClientLogosPaginationQueryDto } from './dtos/client-logos-pagination-query.dto';

import { CurrentAdmin } from 'src/core/decorators/current-admin.decorator';
import type { AuthenticatedAdmin } from 'src/core/interfaces/jwt-payload.interface';
import { AdminRoute } from 'src/core/decorators/admin-route.decorator';
import { Public } from 'src/core/decorators/public.decorator';

// File validation configuration

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIME_REGEX = /^image\/(jpeg|png|webp)$/;

// Shared image validation pipe for create and update.

const logoFilePipe = (fileIsRequired: boolean) =>
  new ParseFilePipe({
    validators: [
      new MaxFileSizeValidator({
        maxSize: MAX_FILE_SIZE,
        message: 'File size must not exceed 2 MB',
      }),
      new FileTypeValidator({
        fileType: ALLOWED_MIME_REGEX,
      }),
    ],
    fileIsRequired,
    exceptionFactory: (error) => {
      if (error.includes('size')) {
        return new BadRequestException(
          'File size must not exceed 2 MB',
        );
      }

      if (error.includes('type')) {
        return new BadRequestException(
          'Only JPG, PNG, and WebP files are allowed',
        );
      }

      return new BadRequestException(error);
    },
  });

@Controller()
export class ClientLogosController {
  constructor(
    private readonly clientLogosService: ClientLogosService,
  ) {}

  // Public: client logos displayed on the website.

  @Public()
  @ApiTags('Public')
  @Get('public/client-logos')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({
    summary: 'Get client logos displayed on the website',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 100,
    description: 'Number of logos to return (1–100).',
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
  @ApiOkResponse({ type: ClientLogosListDto })
  @ApiBadRequestResponse({
    description: 'Invalid pagination query or cursor',
  })
  getClientLogos(
    @Query() query: ClientLogosPaginationQueryDto,
  ) {
    return this.clientLogosService.getLogos(query);
  }

  // Admin: list client logos.

  @AdminRoute('Client Logo')
  @Get('admin/client-logos')
  @ApiOperation({ summary: 'List client logos' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 100,
    description: 'Number of logos to return (1–100).',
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
  @ApiOkResponse({ type: ClientLogosListDto })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiBadRequestResponse({
    description: 'Invalid pagination query or cursor',
  })
  listAdminClientLogos(
    @Query() query: ClientLogosPaginationQueryDto,
  ) {
    return this.clientLogosService.getLogos(query);
  }

  // Admin: create a client logo.

  @AdminRoute('Client Logo')
  @Post('admin/client-logos')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Add a client logo' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          example: 'ABC Company',
        },
        image: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['name', 'image'],
    },
  })
  @ApiCreatedResponse({
    type: ClientLogoMutationResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid name, image type, or image size',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiForbiddenResponse({
    description: 'Invalid origin or CSRF token',
  })
  async createClientLogo(
    @Body() dto: CreateClientLogosDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Ip() ip: string,
    @UploadedFile(logoFilePipe(true))
    image: Express.Multer.File,
  ) {
    return this.clientLogosService.createLogos(
      dto,
      { adminId: admin.id, ip },
      image,
    );
  }

  // Admin: update a client logo.

  @AdminRoute('Client Logo')
  @Patch('admin/client-logos/:id')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Update a client logo name, image, or both',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          example: 'ABC Company',
        },
        image: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOkResponse({
    type: ClientLogoMutationResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No active client logo with this ID',
  })
  @ApiBadRequestResponse({
    description: 'Invalid ID, name, or image',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiForbiddenResponse({
    description: 'Invalid origin or CSRF token',
  })
  async updateClientLogo(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientLogosDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Ip() ip: string,
    @UploadedFile(logoFilePipe(false))
    image?: Express.Multer.File,
  ) {
    return this.clientLogosService.updateClientLogos(
      id,
      dto,
      { adminId: admin.id, ip },
      image,
    );
  }

  // Admin: soft-delete a client logo.

  @AdminRoute('Client Logo')
  @Delete('admin/client-logos/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Soft-delete a client logo',
  })
  @ApiOkResponse({
    type: ClientLogoDeleteResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'No active client logo with this ID',
  })
  @ApiUnauthorizedResponse({
    description: 'Authentication required',
  })
  @ApiForbiddenResponse({
    description: 'Invalid origin or CSRF token',
  })
  async deleteClientLogo(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Ip() ip: string,
  ) {
    return this.clientLogosService.deleteLogo(
      id,
      { adminId: admin.id, ip },
    );
  }
}
