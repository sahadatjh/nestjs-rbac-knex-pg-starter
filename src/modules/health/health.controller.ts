import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { Knex } from 'knex';
import { KNEX_CONNECTION } from '../../database/database.module';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(@Inject(KNEX_CONNECTION) private readonly knex: Knex) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Check application and database health' })
  async checkHealth() {
    try {
      // Test DB connection
      await this.knex.raw('SELECT 1');
      return { 
        status: 'ok', 
        database: 'connected',
        timestamp: new Date().toISOString() 
      };
    } catch (error) {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
