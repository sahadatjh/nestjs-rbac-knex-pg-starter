import { Module } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { PermissionsController } from './permissions.controller';
import { PermissionsRepository } from './permissions.repository';

@Module({
  providers: [PermissionsService, PermissionsRepository],
  controllers: [PermissionsController],
  exports: [PermissionsService, PermissionsRepository],
})
export class PermissionsModule {}
