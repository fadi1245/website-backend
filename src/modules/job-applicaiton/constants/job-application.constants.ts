import type { SortField } from 'src/shared/services/pagination.service';

export const APPLICATIONS_ORDER: SortField[] = [
  {
    field: 'appliedAt',
    direction: 'desc',
    type: 'date',
  },
  {
    field: 'id',
    direction: 'desc',
    type: 'string',
  },
];

export const APPLICATIONS_DEFAULT_LIMIT = 20;