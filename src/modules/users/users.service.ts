import { Injectable, Inject } from '@nestjs/common';
import { Knex } from 'knex';
import { KNEX_CONNECTION } from '../../database/database.module';
import { UsersRepository } from './users.repository';
import { User, UserPublic } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @Inject(KNEX_CONNECTION) private readonly knex: Knex,
    private readonly usersRepository: UsersRepository,
  ) {}

  async findAll(): Promise<UserPublic[]> {
    const users = await this.usersRepository.findAll();
    return users.map(this.sanitize);
  }

  async findById(id: number): Promise<UserPublic | undefined> {
    const user = await this.usersRepository.findById(id);
    return user ? this.sanitize(user) : undefined;
  }

  sanitize(user: User): UserPublic {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, deleted_at, ...rest } = user;
    return rest;
  }
}
