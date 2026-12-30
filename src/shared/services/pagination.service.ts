
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

export interface SortField {
  field: string;
  direction: 'asc' | 'desc';
  type: 'number' | 'date' | 'string';
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface PaginationMetadata {
  total: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextCursor: string | null;
  prevCursor: string | null;
}

export interface DetailedPage<T> extends Page<T> {
  prevCursor: string | null;
  pagination: PaginationMetadata;
}

type PaginationDirection = 'next' | 'prev';

// Prisma's where and orderBy types differ per model, so they are loosely typed here.
/* eslint-disable @typescript-eslint/no-explicit-any */
interface FetchArgs {
  where?: any;
  orderBy: any[];
  take: number;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

interface PaginationOptions<T, R> {
  order: SortField[];
  limit: number;
  cursor?: string;
  where?: Record<string, unknown>;
  fetch: (args: FetchArgs) => Promise<T[]>;
  map?: (row: T) => R | Promise<R>;
}

type StandardPaginationOptions<T, R> = PaginationOptions<T, R> & {
  count?: undefined;
  direction?: undefined;
};

type DetailedPaginationOptions<T, R> = PaginationOptions<T, R> & {
  count: () => Promise<number>;
  direction?: PaginationDirection;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class PaginationService {
  constructor(private readonly config: ConfigService) {}

  // Enhanced pagination: enabled when count is provided.
  async paginate<T extends Record<string, any>, R = T>(
    options: DetailedPaginationOptions<T, R>,
  ): Promise<DetailedPage<R>>;

  // Existing pagination: unchanged for current module consumers.
  async paginate<T extends Record<string, any>, R = T>(
    options: StandardPaginationOptions<T, R>,
  ): Promise<Page<R>>;

  async paginate<T extends Record<string, any>, R = T>(
    options: PaginationOptions<T, R> & {
      count?: () => Promise<number>;
      direction?: PaginationDirection;
    },
  ): Promise<Page<R> | DetailedPage<R>> {
    const {
      order,
      limit,
      cursor,
      where,
      fetch,
      map,
      count,
    } = options;

    const direction: PaginationDirection = count
      ? options.direction ?? 'next'
      : 'next';

    const values = this.decode(cursor, order);

    const keyset = values
      ? this.keysetWhere(order, values, direction)
      : undefined;

    const combinedWhere =
      keyset && where
        ? { AND: [where, keyset] }
        : (keyset ?? where);

    // Reverse sorting when requesting the previous page.
    const effectiveOrder =
      direction === 'prev'
        ? order.map((field) => ({
            [field.field]:
              field.direction === 'asc' ? 'desc' : 'asc',
          }))
        : order.map((field) => ({
            [field.field]: field.direction,
          }));

    let rows: T[];
    let total: number | undefined;

    if (count) {
      [rows, total] = await Promise.all([
        fetch({
          where: combinedWhere,
          orderBy: effectiveOrder,
          take: limit + 1,
        }),
        count(),
      ]);
    } else {
      rows = await fetch({
        where: combinedWhere,
        orderBy: effectiveOrder,
        take: limit + 1,
      });
    }

    const hasMore = rows.length > limit;
    let items = hasMore ? rows.slice(0, limit) : rows;

    // Restore original sorting order after fetching a previous page.
    if (direction === 'prev' && count) {
      items = items.reverse();
    }

    const first = items[0];
    const last = items[items.length - 1];

    // Enhanced pagination response.
    if (count) {
      const hasNextPage =
        direction === 'prev' ? !!cursor : hasMore;

      const hasPrevPage =
        direction === 'prev' ? hasMore : !!cursor;

      const nextCursor =
        hasNextPage && last
          ? this.encode(order, last)
          : null;

      const prevCursor =
        hasPrevPage && first
          ? this.encode(order, first)
          : null;

      return {
        items: await Promise.all(
          items.map((row) => (map ? map(row) : (row as unknown as R))),
        ),
        nextCursor,
        prevCursor,
        pagination: {
          total: total!,
          limit,
          totalPages: Math.ceil(total! / limit),
          hasNextPage,
          hasPrevPage,
          nextCursor,
          prevCursor,
        },
      };
    }

    // Original response structure for all existing consumers.
    return {
      nextCursor: hasMore && last
        ? this.encode(order, last)
        : null,
      items: await Promise.all(
        items.map((row) => (map ? map(row) : (row as unknown as R))),
      ),
    };
  }

  /**
   * Builds the keyset condition for either the next or previous page.
   */
  private keysetWhere(
    order: SortField[],
    values: unknown[],
    direction: PaginationDirection,
  ) {
    const branches = order.map((field, i) => {
      const equalBefore = order
        .slice(0, i)
        .map((previous, j) => ({
          [previous.field]: values[j],
        }));

      const isGreater =
        (field.direction === 'asc') === (direction === 'next');

      const comparison = {
        [field.field]: {
          [isGreater ? 'gt' : 'lt']: values[i],
        },
      };

      return equalBefore.length
        ? { AND: [...equalBefore, comparison] }
        : comparison;
    });

    return { OR: branches };
  }

  private sign(payload: string): string {
    const secret = `cursor:${this.config.getOrThrow<string>('JWT_SECRET')}`;

    return createHmac('sha256', secret)
      .update(payload)
      .digest('base64url');
  }

  private encode(
    order: SortField[],
    row: Record<string, unknown>,
  ): string {
    const payload = Buffer.from(
      JSON.stringify({
        f: order.map((o) => o.field),
        v: order.map((o) => {
          const value = row[o.field];

          if (value === undefined) {
            throw new Error(
              `Pagination: sort field "${o.field}" is missing from the fetched rows`,
            );
          }

          return value instanceof Date ? value.toISOString() : value;
        }),
      }),
    ).toString('base64url');

    return `${payload}.${this.sign(payload)}`;
  }

  private decode(
    cursor: string | undefined,
    order: SortField[],
  ): unknown[] | null {
    if (!cursor) return null;

    const invalid = () =>
      new BadRequestException({
        error: 'invalid_cursor',
        message: 'Invalid cursor.',
      });

    const [payload, signature] = cursor.split('.');

    if (!payload || !signature) throw invalid();

    const expected = Buffer.from(this.sign(payload));
    const received = Buffer.from(signature);

    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    ) {
      throw invalid();
    }

    let parsed: { f?: unknown; v?: unknown };

    try {
      parsed = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      );
    } catch {
      throw invalid();
    }

    const fields = parsed.f;
    const values = parsed.v;

    if (
      !Array.isArray(fields) ||
      !Array.isArray(values) ||
      fields.length !== order.length ||
      values.length !== order.length ||
      fields.some((name, i) => name !== order[i].field)
    ) {
      throw invalid();
    }

    return values.map((value, i) => {
      const { type, field } = order[i];

      if (
        type === 'number' &&
        typeof value === 'number' &&
        Number.isFinite(value)
      ) {
        return value;
      }

      if (type === 'date' && typeof value === 'string') {
        const date = new Date(value);

        if (!Number.isNaN(date.getTime())) return date;
      }

      if (type === 'string' && typeof value === 'string') {
        if (field === 'id' && !UUID_PATTERN.test(value)) {
          throw invalid();
        }

        return value;
      }

      throw invalid();
    });
  }
}
