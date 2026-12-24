import type { SortField } from 'src/shared/services/pagination.service';

export const LEADS_ORDER: SortField[] = [
  {
    field: 'receivedAt',
    direction: 'desc',
    type: 'date',
  },
  {
    field: 'id',
    direction: 'desc',
    type: 'string',
  },
];

export const LEADS_DEFAULT_LIMIT = 20;