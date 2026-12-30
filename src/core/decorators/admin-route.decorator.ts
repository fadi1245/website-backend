
import { applyDecorators } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { THROTTLE } from '../../shared/constants/throttle.constant';

/**
 * Put on every admin route.
 * - Groups the route under "Admin / <tag>" in Swagger.
 * - Documents cookie-based authentication.
 * - Applies the admin rate limit.
 *
 * Authentication is enforced by the global JWT guard.
 */
export const AdminRoute = (tag: string) =>
  applyDecorators(
    ApiTags(`Admin / ${tag}`),
    ApiCookieAuth('cookie-auth'),
    Throttle(THROTTLE.admin),
  );
