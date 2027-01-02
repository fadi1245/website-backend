
import { createHmac, timingSafeEqual } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedAdmin } from 'src/core/interfaces/jwt-payload.interface';

export function generateCsrfToken(
  admin: AuthenticatedAdmin,
  config: ConfigService,
): string {
  const secret = config.get<string>('JWT_SECRET');

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return createHmac('sha256', secret)
    .update(
      `thijar:csrf:v1:${admin.id}:${admin.tokenVersion}:${admin.sessionStartedAt}`,
    )
    .digest('hex');
}

export function verifyCsrfToken(
  suppliedToken: unknown,
  admin: AuthenticatedAdmin,
  config: ConfigService,
): boolean {
  if (
    typeof suppliedToken !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(suppliedToken)
  ) {
    return false;
  }

  const expected = Buffer.from(generateCsrfToken(admin, config), 'hex');
  const supplied = Buffer.from(suppliedToken, 'hex');

  return (
    supplied.length === expected.length &&
    timingSafeEqual(supplied, expected)
  );
}
