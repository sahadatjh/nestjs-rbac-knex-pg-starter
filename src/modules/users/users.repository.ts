import { Injectable, Inject } from '@nestjs/common';
import { Knex } from 'knex';
import { KNEX_CONNECTION } from '../../database/database.module';
import { User } from './user.entity';
import { BaseRepository } from '../../database/base.repository';

@Injectable()
export class UsersRepository extends BaseRepository<User> {
  constructor(@Inject(KNEX_CONNECTION) knex: Knex) {
    super(knex, 'users');
  }

  // findById, findByUuid, create, update, delete, softDelete, findAll
  // are all inherited from BaseRepository.

  async findByEmail(email: string, includeDeleted = false): Promise<User | undefined> {
    return this.getQueryBuilder(includeDeleted)
      .where(`${this.tableName}.email`, email)
      .first();
  }

  async updatePassword(id: number, hashedPassword: string): Promise<void> {
    // We can use the inherited knex reference or update method
    await this.update(id, { password: hashedPassword } as Partial<User>);
  }
}
