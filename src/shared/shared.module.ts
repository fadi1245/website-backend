import { Global, Module } from '@nestjs/common';
import { DataBaseModule } from '../database/database.module';
import { PaginationService } from './services/pagination.service';
import { AuditService } from './services/audit.service';
import { UtilityService } from './services/utility.service';
import { EmailService } from './services/email.service';

/** Helpers every module can use without importing anything. */
@Global()
@Module({
  imports: [DataBaseModule],
  providers: [PaginationService, AuditService, UtilityService, EmailService],
  exports: [PaginationService, AuditService, UtilityService, EmailService],
})
export class SharedModule {}