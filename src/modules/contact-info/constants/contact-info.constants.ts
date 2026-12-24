import { SortField } from "src/shared/services/pagination.service";

export const CONTACT_ORDER: SortField[] = [
    { field: 'sortOrder', direction: 'asc', type: 'number' },
    { field: 'createdAt', direction: 'asc', type: 'date' },
    { field: 'id', direction: 'asc', type: 'string' },
  ];

  export const CONTACT_INFO_DEFAULT_LIMIT = 100;