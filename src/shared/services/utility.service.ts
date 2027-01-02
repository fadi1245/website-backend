
import { Injectable } from '@nestjs/common';

type ResponseStatus = 'success' | 'error';

@Injectable()
export class UtilityService {
  createResponse<T>(
    status: ResponseStatus,
    message: string,
    data: T,
    pagination?: unknown,
  ): {
    status: ResponseStatus;
    message: string;
    data: T;
    pagination?: unknown;
  };

  createResponse(
    status: ResponseStatus,
    message: string,
    data?: undefined,
    pagination?: unknown,
  ): {
    status: ResponseStatus;
    message: string;
    pagination?: unknown;
  };

  createResponse<T>(
    status: ResponseStatus,
    message: string,
    data?: T,
    pagination?: unknown,
  ): {
    status: ResponseStatus;
    message: string;
    data?: T;
    pagination?: unknown;
  } {
    return {
      status,
      message,
      ...(data !== undefined && { data }),
      ...(pagination !== undefined && { pagination }),
    };
  }
}
