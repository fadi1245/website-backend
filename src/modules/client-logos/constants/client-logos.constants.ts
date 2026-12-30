import { SortField } from 'src/shared/services/pagination.service';

export const MAX_FILE_SIZE = 2 * 1024 * 1024;
export const ALLOWED_MIME_REGEX = /^image\/(jpeg|png|webp)$/;

export const CLIENT_ORDER: SortField[] = [
  { field: 'sortOrder', direction: 'asc', type: 'number' },
  { field: 'createdAt', direction: 'asc', type: 'date' },
  { field: 'id', direction: 'asc', type: 'string' },
];

export const CLIENT_LOGOS_DEFAULT_LIMIT = 100;
