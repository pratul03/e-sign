import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class UtilsService {
  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {}

  generateInviteToken(organizationId: string, email: string) {
    return this.jwtService.sign(
      { organizationId, email, type: 'invite' },
      {
        expiresIn: '7d',
        secret: this.configService.get('JWT_SECRET'),
      },
    );
  }

  verifyInviteToken(token: string) {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.get('JWT_SECRET'),
      });
    } catch {
      throw new BadRequestException('Invalid or expired invite token');
    }
  }

  generateSigningUrl(envelopeId: string, recipientEmail: string) {
    const token = this.jwtService.sign(
      { envelopeId, email: recipientEmail, type: 'signing' },
      {
        expiresIn: '30d',
        secret: this.configService.get('JWT_SECRET'),
      },
    );

    return `${this.configService.get('APP_URL')}/sign/${envelopeId}?token=${token}`;
  }
}
