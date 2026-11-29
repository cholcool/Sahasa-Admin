import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { CronSecretGuard } from '#src/common/guards/cron-secret.guard.js';
import { AuthCleanupService } from './auth-cleanup.service.js';

/**
 * hPanel cron เรียกทุก 5 นาที:
 *   curl -s -X POST -H "x-cron-secret: $CRON_SECRET" https://<domain>/api/jobs/run
 * ต้องจบงานภายใน 120 วินาที (request timeout ของ Hostinger) งานที่เหลือให้รอรอบถัดไป
 */
@Controller('jobs')
// Cron has no login session; CronSecretGuard protects this controller instead
@AllowAnonymous()
@UseGuards(CronSecretGuard)
export class JobsController {
  constructor(private readonly authCleanup: AuthCleanupService) {}

  @Post('run')
  @HttpCode(200)
  async run() {
    const authCleanup = await this.authCleanup.run();
    // TODO: ดึงงานจากตาราง jobs (sync order, ประมวลผล webhook, retry) ตามลำดับ next_retry_at
    return { processed: 0, authCleanup };
  }
}
