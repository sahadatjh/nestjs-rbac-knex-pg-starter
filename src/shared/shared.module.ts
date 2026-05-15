import { Global, Module } from '@nestjs/common';
import { RbacService } from './rbac.service';
import { MailService } from './services/mail.service';

@Global()
@Module({
  providers: [RbacService, MailService],
  exports: [RbacService, MailService],
})
export class SharedModule {}
