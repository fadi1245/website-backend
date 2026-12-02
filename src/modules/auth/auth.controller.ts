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
} from '../../core/auth-cookie.config';
import { THROTTLE } from '../../shared/utils/throttle.constant';
import { AuthService } from './auth.service';
import {
  AuthSessionResponseDto,
  LoginDto,
  MeResponseDto,
} from './dtos/auth.dto';
import { generateCsrfToken } from 'src/core/csrf-token.util';

@ApiTags('Admin / Auth')
@Controller('admin/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Throttle(THROTTLE.login)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    const { accessToken, expiresAt, admin } = await this.authService.login(dto);

    const maxAge = Math.max(0, Date.parse(expiresAt) - Date.now());

    response.cookie(
      getAuthCookieName(this.config),
      accessToken,
      getAuthCookieOptions(this.config, maxAge),
    );

    return { expiresAt, admin };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Refresh the session token without exceeding the 8-hour session limit',
  })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  async refresh(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    const {
      accessToken,
      expiresAt,
      admin: adminProfile,
    } = await this.authService.refresh(admin);

    const maxAge = Math.max(0, Date.parse(expiresAt) - Date.now());

    response.cookie(
      getAuthCookieName(this.config),
      accessToken,
      getAuthCookieOptions(this.config, maxAge),
    );

    return { expiresAt, admin: adminProfile };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Sign out and invalidate the current session' })
  @ApiNoContentResponse()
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

  @Get('csrf')
  @ApiOperation({ summary: 'Get a CSRF token for the current session' })
  @ApiOkResponse({
    schema: {
      example: {
        csrfToken: 'example-csrf-token',
      },
    },
  })
  getCsrfToken(@CurrentAdmin() admin: AuthenticatedAdmin): {
    csrfToken: string;
  } {
    return {
      csrfToken: generateCsrfToken(admin, this.config),
    };
  }

  @Get('me')
  @ApiOperation({ summary: 'Get the currently signed-in admin profile' })
  @ApiOkResponse({ type: MeResponseDto })
  me(@CurrentAdmin() admin: AuthenticatedAdmin): MeResponseDto {
    return this.authService.getProfile(admin);
  }
}
