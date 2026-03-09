import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, info: any, context: any, status: any) {
    // Allow request even if auth fails - the user will just be undefined
    // This is useful for endpoints that work with or without auth
    return user || null;
  }
}
