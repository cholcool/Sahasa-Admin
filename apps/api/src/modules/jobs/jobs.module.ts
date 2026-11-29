import { Module } from '@nestjs/common';
import { AuthCleanupService } from './auth-cleanup.service.js';
import { JobsController } from './jobs.controller.js';

@Module({ controllers: [JobsController], providers: [AuthCleanupService] })
export class JobsModule {}
