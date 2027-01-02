import type { SortField } from 'src/shared/services/pagination.service';

export const JOBS_ORDER: SortField[] = [
  { field: 'createdAt', direction: 'asc', type: 'date' },
  { field: 'id', direction: 'asc', type: 'string' },
];

export const JOB_LISTINGS_DEFAULT_LIMIT = 20;