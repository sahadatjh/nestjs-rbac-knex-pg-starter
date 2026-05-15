export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface SortOptions {
  column: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    lastPage: number;
    limit: number;
  };
}

export interface QueryFilters {
  [column: string]: any;
}
