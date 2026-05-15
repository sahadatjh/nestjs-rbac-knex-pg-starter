import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('roles', (table) => {
    table.timestamp('deleted_at').nullable();
  });
  
  await knex.schema.alterTable('permissions', (table) => {
    table.timestamp('deleted_at').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('roles', (table) => {
    table.dropColumn('deleted_at');
  });
  
  await knex.schema.alterTable('permissions', (table) => {
    table.dropColumn('deleted_at');
  });
}
