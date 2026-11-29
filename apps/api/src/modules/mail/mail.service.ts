import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { Env } from '#src/config/env.js';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Sends mail through Hostinger SMTP. When SMTP_HOST is not set (local dev),
 * the message is written to the log instead so links can still be copied.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | undefined;
  private readonly from: string;
  private readonly production: boolean;

  constructor(config: ConfigService<Env, true>) {
    this.from = config.get('MAIL_FROM', { infer: true });
    this.production = config.get('NODE_ENV', { infer: true }) === 'production';
    const host = config.get('SMTP_HOST', { infer: true });
    if (host) {
      const port = config.get('SMTP_PORT', { infer: true });
      this.transporter = createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
          user: config.get('SMTP_USER', { infer: true }) ?? '',
          pass: config.get('SMTP_PASSWORD', { infer: true }) ?? '',
        },
      });
    }
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transporter) {
      // Never write reset links (secret tokens) to production logs
      if (this.production) throw new Error('SMTP_HOST is not configured');
      this.logger.warn(
        `SMTP_HOST not set, mail not sent → ${message.to}: ${message.subject}\n${message.text}`,
      );
      return;
    }
    await this.transporter.sendMail({ from: this.from, ...message });
  }
}
