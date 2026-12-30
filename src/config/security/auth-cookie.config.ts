
import { ConfigService } from '@nestjs/config';
import { CookieOptions } from 'express';

export function getAuthCookieName(config: ConfigService): string {
  const isProduction = config.get<string>('NODE_ENV') === 'production';

  return isProduction ? '__Host-thijar_access' : 'thijar_access';
}

export function getAuthCookieOptions(
  config: ConfigService,
  maxAge?: number,
): CookieOptions {
  const isProduction = config.get<string>('NODE_ENV') === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}
