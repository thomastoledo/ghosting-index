import { Injectable } from '@nestjs/common';
import { AppConfigService } from './app-config.service';
import { StructuredLoggerService } from './structured-logger.service';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class MailService {
  constructor(
    private readonly appConfig: AppConfigService,
    private readonly logger: StructuredLoggerService,
  ) {}

  async send(message: MailMessage): Promise<void> {
    // TODO: Replace console transport with SMTP/provider integration in production.
    this.logger.log(
      {
        event: 'mail.queued',
        to: message.to,
        from: this.appConfig.mailFrom,
        subject: message.subject,
        previewInbox: this.appConfig.mailDevInboxUrl,
        text: message.text,
      },
      MailService.name,
    );
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    await this.send({
      to: email,
      subject: 'Verify your Ghosting Index account',
      text: `Open ${this.appConfig.webBaseUrl}/auth/verify-email?token=${token} to verify your account.`,
    });
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    await this.send({
      to: email,
      subject: 'Reset your Ghosting Index password',
      text: `Open ${this.appConfig.webBaseUrl}/auth/reset-password?token=${token} to choose a new password.`,
    });
  }
}
