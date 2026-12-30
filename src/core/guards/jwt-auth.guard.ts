import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import {
  AuthenticatedAdmin,
  AuthenticatedRequest,
  JwtPayload,
} from '../interfaces/jwt-payload.interface';
import { getSessionLimits, nowInSeconds } from '../../config/security/session.config';
import { getAuthCookieName } from '../../config/security/auth-cookie.config';
import { verifyCsrfToken } from '../security/csrf-token.util';

/**
 * Global guard: every route requires a valid admin token unless it is @Public().
 * Besides checking the token signature and expiry, it checks the database on every
 * request, so a disabled admin or a logged-out token stops working immediately.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const isUnsafe = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(
      request.method.toUpperCase(),
    );

    if (isUnsafe) {
      this.validateOrigin(request, !isPublic);
    }

    if (isPublic) return true;
    if (isPublic) return true;

    const token = this.extractToken(request);
    if (!token) throw this.unauthenticated();

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        algorithms: ['HS256'],
      });
    } catch {
      // Bad signature, malformed, or expired
      throw this.unauthenticated();
    }

    // The 8-hour limit from the original sign-in
    const { maxSeconds } = getSessionLimits(this.config);
    if (
      typeof payload.loginAt !== 'number' ||
      payload.loginAt + maxSeconds <= nowInSeconds()
    ) {
      throw this.unauthenticated();
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        tokenVersion: true,
      },
    });
    if (!admin || !admin.isActive || admin.tokenVersion !== payload.ver) {
      throw this.unauthenticated();
    }

    const authenticatedAdmin: AuthenticatedAdmin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      tokenVersion: admin.tokenVersion,
      sessionStartedAt: payload.loginAt,
    };

    request.admin = authenticatedAdmin;

    // if (
    //   isUnsafe &&
    //   !verifyCsrfToken(
    //     request.headers['x-csrf-token'],
    //     authenticatedAdmin,
    //     this.config,
    //   )
    // ) {
    //   throw new ForbiddenException({
    //     error: 'invalid_csrf_token',
    //     message: 'Invalid or missing CSRF token.',
    //   });
    // }

    ///bypass

    // Skip CSRF validation in development to allow Swagger testing.
    // CSRF protection remains enforced in production.
    const isDevelopment = this.config.get<string>('NODE_ENV') === 'development';

    if (
      isUnsafe &&
      !isDevelopment &&
      !verifyCsrfToken(
        request.headers['x-csrf-token'],
        authenticatedAdmin,
        this.config,
      )
    ) {
      throw new ForbiddenException({
        error: 'invalid_csrf_token',
        message: 'Invalid or missing CSRF token.',
      });
    }

    return true;
  }

  private extractToken(request: AuthenticatedRequest): string | undefined {
    const token = request.cookies?.[getAuthCookieName(this.config)];

    return typeof token === 'string' ? token : undefined;
  }

  private unauthenticated() {
    return new UnauthorizedException({
      error: 'unauthenticated',
      message: 'Please sign in to continue.',
    });
  }

  private validateOrigin(
    request: AuthenticatedRequest,
    required: boolean,
  ): void {
    const origin = request.headers.origin;

    const allowedOrigins = (this.config.get<string>('CORS_ORIGIN') ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    if (!origin) {
      if (required) {
        throw new ForbiddenException({
          error: 'missing_origin',
          message: 'Request origin is required.',
        });
      }

      return;
    }

    if (!allowedOrigins.includes(origin)) {
      throw new ForbiddenException({
        error: 'invalid_origin',
        message: 'Request origin is not allowed.',
      });
    }
  }
}
