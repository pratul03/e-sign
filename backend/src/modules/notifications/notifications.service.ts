import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class NotificationsService {
  private transporter: nodemailer.Transporter;
  private fromAddress: string;

  constructor(private configService: ConfigService) {
    // Initialize transporter with SMTP configuration
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get('SMTP_PORT'),
      secure: this.configService.get('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
    });

    // Set the from address (SMTP_FROM takes precedence, fallback to constructed address)
    this.fromAddress = this.configService.get('SMTP_FROM') ||
      `${this.configService.get('EMAIL_FROM_NAME')} <${this.configService.get('SMTP_USER')}>`;
  }

  async sendInvitationEmail(
    to: string,
    organizationName: string,
    inviterName: string,
  ): Promise<void> {
    const html = `
      <h2>You're invited to ${organizationName}</h2>
      <p>${inviterName} has invited you to join ${organizationName} on E-Sign.</p>
      <p>
        <a href="${this.configService.get('APP_URL')}/auth/sign-up?email=${encodeURIComponent(to)}">
          Accept Invitation
        </a>
      </p>
      <p>If you don't have an account yet, you'll be guided to create one.</p>
    `;

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: `Invitation to ${organizationName} on E-Sign`,
      html,
    });
  }

  async sendEnvelopeInvitation(
    to: string,
    envelopeTitle: string,
    signingUrl: string,
  ): Promise<void> {
    const html = `
      <h2>Document Signature Request</h2>
      <p>You have been asked to sign the document: <strong>${envelopeTitle}</strong></p>
      <p>
        <a href="${signingUrl}">
          Review & Sign Document
        </a>
      </p>
      <p>This link will expire in 30 days.</p>
    `;

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: `Signature Request: ${envelopeTitle}`,
      html,
    });
  }

  async sendSignatureReminder(
    to: string,
    envelopeTitle: string,
    signingUrl: string,
  ): Promise<void> {
    const html = `
      <h2>Reminder: Document Awaiting Your Signature</h2>
      <p>The following document is still awaiting your signature:</p>
      <p><strong>${envelopeTitle}</strong></p>
      <p>
        <a href="${signingUrl}">
          Sign Document Now
        </a>
      </p>
    `;

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: `Reminder: Signature Needed for ${envelopeTitle}`,
      html,
    });
  }

  async sendCompletionEmail(
    to: string,
    envelopeTitle: string,
    downloadUrl: string,
  ): Promise<void> {
    const html = `
      <h2>Document Signing Complete</h2>
      <p>All signatures have been collected for: <strong>${envelopeTitle}</strong></p>
      <p>
        <a href="${downloadUrl}">
          Download Signed Document
        </a>
      </p>
    `;

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: `Completed: ${envelopeTitle}`,
      html,
    });
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const html = `
      <h2>Reset Your Password</h2>
      <p>You requested to reset your password. Click the link below:</p>
      <p>
        <a href="${resetUrl}">
          Reset Password
        </a>
      </p>
      <p>This link expires in 1 hour.</p>
      <p>If you didn't request this, ignore this email.</p>
    `;

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: 'Reset Your E-Sign Password',
      html,
    });
  }
}
