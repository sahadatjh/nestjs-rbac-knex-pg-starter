import type { Knex } from 'knex';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Always resolve .env from the project root, regardless of CWD
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const connection: Knex.PgConnectionConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nestjs_template',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
};

const config: { [key: string]: Knex.Config } = {
  development: {
    client: 'pg',
    connection,
    pool: { min: 2, max: 10 },
    migrations: {
      directory: './migrations',
      extension: 'ts',
    },
  },
  production: {
    client: 'pg',
    connection,
    pool: { min: 2, max: 10 },
    migrations: {
      directory: './migrations',
      extension: 'ts',
    },
  },
};

export default config;
