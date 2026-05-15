import { Knex } from 'knex';
import {
  PaginatedResult,
  PaginationOptions,
  QueryFilters,
  SortOptions,
} from './types/query.types';

/**
 * BaseRepository - Provides standard CRUD operations, soft-delete handling,
 * and reusable query helpers (pagination, sorting, filtering).
 *
 * Generic Type T represents the database entity interface.
 */
export abstract class BaseRepository<T extends Record<string, any>> {
  constructor(
    protected readonly knex: Knex,
    protected readonly tableName: string,
  ) {}

  /**
   * Get the base query builder for this table.
   * By default, it excludes soft-deleted records.
   */
  protected getQueryBuilder(includeDeleted = false): Knex.QueryBuilder<T> {
    const query = this.knex<T>(this.tableName);
    if (!includeDeleted) {
      // Assuming 'deleted_at' is the standard soft-delete column
      query.whereNull(`${this.tableName}.deleted_at`);
    }
    return query;
  }

  // ─── CRUD Operations ──────────────────────────────────────────────────────

  async findById(id: number, includeDeleted = false): Promise<T | undefined> {
    return this.getQueryBuilder(includeDeleted)
      .where(`${this.tableName}.id`, id)
      .first();
  }

  async findByUuid(uuid: string, includeDeleted = false): Promise<T | undefined> {
    return this.getQueryBuilder(includeDeleted)
      .where(`${this.tableName}.uuid`, uuid)
      .first();
  }

  async findAll(includeDeleted = false): Promise<T[]> {
    return this.getQueryBuilder(includeDeleted).select('*') as unknown as Promise<T[]>;
  }

  async create(data: Partial<T>): Promise<T> {
    const [record] = await this.knex<T>(this.tableName).insert(data as any).returning('*');
    return record as T;
  }

  async update(id: number, data: Partial<T>): Promise<T | undefined> {
    const [record] = await this.getQueryBuilder()
      .where(`${this.tableName}.id`, id)
      .update({ ...data, updated_at: new Date() } as any)
      .returning('*');
    return record as T;
  }

  /** Hard delete */
  async delete(id: number): Promise<void> {
    await this.knex<T>(this.tableName).where(`${this.tableName}.id`, id).delete();
  }

  /** Soft delete */
  async softDelete(id: number): Promise<void> {
    await this.knex<T>(this.tableName)
      .where(`${this.tableName}.id`, id)
      .update({ deleted_at: new Date(), updated_at: new Date() } as any);
  }

  /** Restore soft-deleted record */
  async restore(id: number): Promise<void> {
    await this.knex<T>(this.tableName)
      .where(`${this.tableName}.id`, id)
      .update({ deleted_at: null, updated_at: new Date() } as any);
  }

  // ─── Query Helpers ────────────────────────────────────────────────────────

  /**
   * Applies exact match filtering based on an object key-value pair.
   */
  protected applyFilters(
    query: Knex.QueryBuilder,
    filters?: QueryFilters,
  ): Knex.QueryBuilder {
    if (!filters) return query;

    Object.entries(filters).forEach(([column, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        // Automatically namespace columns to prevent ambiguous column errors during joins
        const namespacedColumn = column.includes('.')
          ? column
          : `${this.tableName}.${column}`;
        query.where(namespacedColumn, value);
      }
    });

    return query;
  }

  /**
   * Applies sorting.
   */
  protected applySorting(
    query: Knex.QueryBuilder,
    sort?: SortOptions,
    defaultSortColumn = 'created_at',
    defaultSortOrder: 'asc' | 'desc' = 'desc',
  ): Knex.QueryBuilder {
    const column = sort?.column || defaultSortColumn;
    const order = sort?.order || defaultSortOrder;

    const namespacedColumn = column.includes('.')
      ? column
      : `${this.tableName}.${column}`;

    return query.orderBy(namespacedColumn, order);
  }

  /**
   * Paginates a given query builder.
   */
  protected async paginate(
    query: Knex.QueryBuilder,
    options?: PaginationOptions,
  ): Promise<PaginatedResult<T>> {
    const page = Math.max(1, options?.page || 1);
    const limit = Math.max(1, options?.limit || 10);
    const offset = (page - 1) * limit;

    // Clone the query to count total records before applying limit/offset
    const countQuery = query.clone().clearSelect().clearOrder().count('* as total');
    const [countResult] = await countQuery;
    const total = Number(countResult.total) || 0;

    const lastPage = Math.ceil(total / limit);

    // Apply pagination
    const data = await query.limit(limit).offset(offset);

    return {
      data,
      meta: {
        total,
        page,
        lastPage,
        limit,
      },
    };
  }
}
