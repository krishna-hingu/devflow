import type { AppLogger } from '../logging/logger.js';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  actionUrl?: string;
}

export interface EmailAdapter {
  sendEmailVerification(to: string, name: string, verifyUrl: string): Promise<void>;
  sendPasswordReset(to: string, name: string, resetUrl: string): Promise<void>;
  sendPasswordChangedNotice(to: string, name: string): Promise<void>;
}

/**
 * Local development email sink. Logs safe structured notices so developers
 * can inspect verification and reset links locally without external SMTP.
 */
export class ConsoleEmailAdapter implements EmailAdapter {
  constructor(
    private readonly logger: AppLogger,
    private readonly from: string,
  ) {}

  async sendEmailVerification(to: string, name: string, verifyUrl: string): Promise<void> {
    this.logger.info(
      { emailSink: 'console', from: this.from, to, kind: 'verify_email', verifyUrl },
      `Verification email queued for ${name}`,
    );
  }

  async sendPasswordReset(to: string, name: string, resetUrl: string): Promise<void> {
    this.logger.info(
      { emailSink: 'console', from: this.from, to, kind: 'reset_password', resetUrl },
      `Password reset email queued for ${name}`,
    );
  }

  async sendPasswordChangedNotice(to: string, name: string): Promise<void> {
    this.logger.info(
      { emailSink: 'console', from: this.from, to, kind: 'password_changed' },
      `Password changed notification queued for ${name}`,
    );
  }
}

/**
 * In-memory email sink for automated unit and API security tests.
 */
export class MemoryEmailAdapter implements EmailAdapter {
  public readonly sent: EmailMessage[] = [];

  async sendEmailVerification(to: string, name: string, verifyUrl: string): Promise<void> {
    this.sent.push({
      to,
      subject: 'Verify your DevFlow email address',
      text: `Hi ${name}, verify your email at ${verifyUrl}`,
      actionUrl: verifyUrl,
    });
  }

  async sendPasswordReset(to: string, name: string, resetUrl: string): Promise<void> {
    this.sent.push({
      to,
      subject: 'Reset your DevFlow password',
      text: `Hi ${name}, reset your password at ${resetUrl}`,
      actionUrl: resetUrl,
    });
  }

  async sendPasswordChangedNotice(to: string, name: string): Promise<void> {
    this.sent.push({
      to,
      subject: 'Your DevFlow password was changed',
      text: `Hi ${name}, your password was recently changed and all other sessions were signed out.`,
    });
  }
}
