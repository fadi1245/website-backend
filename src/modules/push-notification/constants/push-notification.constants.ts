import type { SortField } from 'src/shared/services/pagination.service';

export const PUSH_NOTIFICATIONS_ORDER: SortField[] = [
  {
    field: 'createdAt',
    direction: 'desc',
    type: 'date',
  },
  {
    field: 'id',
    direction: 'desc',
    type: 'string',
  },
];

export const PUSH_NOTIFICATIONS_DEFAULT_LIMIT = 20;