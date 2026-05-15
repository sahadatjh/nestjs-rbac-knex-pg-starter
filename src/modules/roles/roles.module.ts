import { Module } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { RolesRepository } from './roles.repository';
import { PermissionsModule } from '../permissions/permissions.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [PermissionsModule, UsersModule],
  providers: [RolesService, RolesRepository],
  controllers: [RolesController],
  exports: [RolesService, RolesRepository],
})
export class RolesModule {}
