
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';

import { CurrentAdmin } from '../../core/decorators/current-admin.decorator';
import { Public } from '../../core/decorators/public.decorator';
import type { AuthenticatedAdmin } from '../../core/interfaces/jwt-payload.interface';
import {
  getAuthCookieName,
  getAuthCookieOptions,
} from '../../config/security/auth-cookie.config';

import { THROTTLE } from '../../shared/constants/throttle.constant';
import { UtilityService } from '../../shared/services/utility.service';

import { AuthService } from './auth.service';
import {
  AuthSessionResponseDto,
  LoginDto,
  MeApiResponseDto,
} from './dtos/auth.dto';
import { generateCsrfToken } from 'src/core/security/csrf-token.util';

@ApiTags('Admin / Auth')
@Controller('admin/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
    private readonly utilityService: UtilityService,
  ) {}

  // Admin login

  @Public()
  @Throttle(THROTTLE.login)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  @ApiForbiddenResponse({ description: 'Request origin is not allowed' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    const { accessToken, expiresAt, admin } =
      await this.authService.login(dto);

    const maxAge = Math.max(0, Date.parse(expiresAt) - Date.now());

    response.cookie(
      getAuthCookieName(this.config),
      accessToken,
      getAuthCookieOptions(this.config, maxAge),
    );

    return this.utilityService.createResponse(
      'success',
      'Admin logged in successfully',
      { expiresAt, admin },
    );
  }

  // Refresh admin session

  @ApiCookieAuth('cookie-auth')
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Refresh the session token without exceeding the 8-hour session limit',
  })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required or session expired' })
  @ApiForbiddenResponse({ description: 'Invalid or missing CSRF token' })
  async refreshToken(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    const {
      accessToken,
      expiresAt,
      admin: adminProfile,
    } = await this.authService.refreshToken(admin);

    const maxAge = Math.max(0, Date.parse(expiresAt) - Date.now());

    response.cookie(
      getAuthCookieName(this.config),
      accessToken,
      getAuthCookieOptions(this.config, maxAge),
    );

    return this.utilityService.createResponse(
      'success',
      'Session refreshed successfully',
      { expiresAt, admin: adminProfile },
    );
  }

  // Logout admin

  @ApiCookieAuth('cookie-auth')
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign out and invalidate the current session' })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  @ApiForbiddenResponse({ description: 'Invalid or missing CSRF token' })
  async logout(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.logout(admin.id);

    response.clearCookie(
      getAuthCookieName(this.config),
      getAuthCookieOptions(this.config),
    );
  }

  // Get CSRF token

  @ApiCookieAuth('cookie-auth')
  @Get('csrf')
  @ApiOperation({ summary: 'Get a CSRF token for the current session' })
  @ApiOkResponse({
    schema: {
      example: {
        csrfToken: 'example-csrf-token',
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  getCsrfToken(
    @CurrentAdmin() admin: AuthenticatedAdmin,
  ): { csrfToken: string } {
    return {
      csrfToken: generateCsrfToken(admin, this.config),
    };
  }

  // Get current admin profile

  @ApiCookieAuth('cookie-auth')
  @Get('me')
  @ApiOperation({ summary: 'Get the currently signed-in admin profile' })
  @ApiOkResponse({ type: MeApiResponseDto })
  @ApiUnauthorizedResponse({ description: 'Authentication required' })
  me(@CurrentAdmin() admin: AuthenticatedAdmin): MeApiResponseDto {
    const profile = this.authService.getProfile(admin);

    return this.utilityService.createResponse(
      'success',
      'Admin profile fetched successfully',
      profile,
    );
  }
}
