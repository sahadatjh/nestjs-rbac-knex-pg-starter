import { Injectable, Inject } from '@nestjs/common';
import { Knex } from 'knex';
import { KNEX_CONNECTION } from '../../database/database.module';
import { Permission } from './permission.entity';
import { BaseRepository } from '../../database/base.repository';

@Injectable()
export class PermissionsRepository extends BaseRepository<Permission> {
  constructor(@Inject(KNEX_CONNECTION) knex: Knex) {
    super(knex, 'permissions');
  }

  async findAll(includeDeleted = false): Promise<Permission[]> {
    const query = this.getQueryBuilder(includeDeleted)
      .orderBy('module', 'asc')
      .orderBy('action', 'asc');
    return query;
  }

  async findByName(name: string, includeDeleted = false): Promise<Permission | undefined> {
    return this.getQueryBuilder(includeDeleted)
      .where(`${this.tableName}.name`, name)
      .first();
  }

  async findByIds(ids: number[], includeDeleted = false): Promise<Permission[]> {
    return this.getQueryBuilder(includeDeleted).whereIn(`${this.tableName}.id`, ids);
  }

  async findByModule(module: string, includeDeleted = false): Promise<Permission[]> {
    return this.getQueryBuilder(includeDeleted)
      .where(`${this.tableName}.module`, module)
      .orderBy('action', 'asc');
  }
}
