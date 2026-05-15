import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('permissions', (table) => {
    table.increments('id').primary();
    // Format: module.action  e.g. user.create, role.assign
    table.string('name', 100).notNullable().unique();
    table.string('module', 100).notNullable(); // e.g. user, role, permission
    table.string('action', 100).notNullable(); // e.g. create, read, update, delete
    table.string('description', 255).nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    table.unique(['module', 'action']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('permissions');
}
