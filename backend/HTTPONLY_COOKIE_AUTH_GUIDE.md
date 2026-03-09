# HTTPOnly Cookie-Based Authentication Implementation

## Overview

This document explains how to implement secure HTTPOnly cookie-based authentication in the NestJS backend to work with the frontend's Zustand + Axios setup.

**Key Points:**
- ✅ Tokens stored as HTTPOnly cookies (secure, XSS-proof)
- ✅ Automatic cookie inclusion in requests via `withCredentials`
- ✅ No tokens in response bodies or localStorage
- ✅ CSRF protection via SameSite attribute
- ✅ Automatic token refresh on 401 responses

---

## Backend Implementation

### 1. Install Required Packages

```bash
npm install cookie-parser express-session
npm install @nestjs/common cookie
```

### 2. Update Auth Service

Create or update your auth service to set cookies:

```typescript
// src/modules/auth/auth.service.ts

import { Injectable, BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  /**
   * Create access and refresh tokens and set them as HTTPOnly cookies
   */
  async setAuthCookies(res: Response, userId: string, organizationId?: string) {
    // Generate tokens
    const accessToken = this.jwtService.sign(
      { userId, organizationId },
      { expiresIn: '24h', secret: process.env.JWT_ACCESS_SECRET }
    );

    const refreshToken = this.jwtService.sign(
      { userId, organizationId },
      { expiresIn: '7d', secret: process.env.JWT_REFRESH_SECRET }
    );

    // Set HTTPOnly cookies
    res.cookie('accessToken', accessToken, {
      httpOnly: true, // ✅ JavaScript cannot access this
      secure: process.env.NODE_ENV === 'production', // Only HTTPS in production
      sameSite: 'strict', // ✅ CSRF protection
      maxAge: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
      path: '/', // Available to entire site
      domain: process.env.COOKIE_DOMAIN || 'localhost', // Your domain
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
      domain: process.env.COOKIE_DOMAIN || 'localhost',
    });
  }

  /**
   * Clear authentication cookies on logout
   */
  async clearAuthCookies(res: Response) {
    res.clearCookie('accessToken', {
      httpOnly: true,
      path: '/',
      domain: process.env.COOKIE_DOMAIN || 'localhost',
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      path: '/',
      domain: process.env.COOKIE_DOMAIN || 'localhost',
    });
  }

  /**
   * Sign up user
   */
  async signUp(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    organizationName: string,
    res: Response,
  ) {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
      },
    });

    // Create organization if provided
    let organization = null;
    if (organizationName) {
      organization = await this.prisma.organization.create({
        data: {
          name: organizationName,
          slug: organizationName.toLowerCase().replace(/\s+/g, '-'),
        },
      });

      // Add user as OWNER
      await this.prisma.membership.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          role: 'OWNER',
        },
      });
    }

    // Set HTTPOnly cookies
    await this.setAuthCookies(res, user.id, organization?.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      organization: organization || undefined,
    };
  }

  /**
   * Sign in user
   */
  async signIn(email: string, password: string, res: Response) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password!))) {
      throw new BadRequestException('Invalid email or password');
    }

    // Get user's organizations
    const memberships = await this.prisma.membership.findMany({
      where: { userId: user.id },
      include: { organization: true },
    });

    // Set HTTPOnly cookies - use first organization if available
    const primaryOrg = memberships[0]?.organization;
    await this.setAuthCookies(res, user.id, primaryOrg?.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      organizations: memberships.map((m) => m.organization),
    };
  }

  /**
   * Refresh access token
   */
  async refresh(refreshToken: string, res: Response) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });

      // Generate new access token
      const newAccessToken = this.jwtService.sign(
        { userId: payload.userId, organizationId: payload.organizationId },
        { expiresIn: '24h', secret: process.env.JWT_ACCESS_SECRET }
      );

      // Update access token cookie
      res.cookie('accessToken', newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000,
        path: '/',
        domain: process.env.COOKIE_DOMAIN || 'localhost',
      });

      return { message: 'Token refreshed' };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Logout user
   */
  async logout(res: Response) {
    await this.clearAuthCookies(res);
    return { message: 'Logged out successfully' };
  }
}
```

### 3. Update Auth Controller

```typescript
// src/modules/auth/auth.controller.ts

import { Controller, Post, Body, Res, UseGuards, Get, Req } from '@nestjs/common';
import { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { JwtGuard } from '@/common/guards/jwt-auth.guard';

@Controller('v1/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('sign-up')
  async signUp(
    @Body('email') email: string,
    @Body('password') password: string,
    @Body('firstName') firstName: string,
    @Body('lastName') lastName: string,
    @Body('organizationName') organizationName: string,
    @Res() res: Response,
  ) {
    const data = await this.authService.signUp(
      email,
      password,
      firstName,
      lastName,
      organizationName,
      res,
    );

    res.status(201).json({
      statusCode: 201,
      message: 'User created successfully',
      data,
    });
  }

  @Post('sign-in')
  async signIn(
    @Body('email') email: string,
    @Body('password') password: string,
    @Res() res: Response,
  ) {
    const data = await this.authService.signIn(email, password, res);

    res.status(200).json({
      statusCode: 200,
      message: 'Signed in successfully',
      data,
    });
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    const refreshToken = req.cookies['refreshToken'];

    if (!refreshToken) {
      return res.status(401).json({
        statusCode: 401,
        message: 'No refresh token provided',
      });
    }

    const data = await this.authService.refresh(refreshToken, res);

    res.status(200).json({
      statusCode: 200,
      message: 'Token refreshed',
      data,
    });
  }

  @Post('logout')
  @UseGuards(JwtGuard)
  async logout(@Res() res: Response) {
    const data = await this.authService.logout(res);

    res.status(200).json({
      statusCode: 200,
      message: 'Logged out successfully',
      data,
    });
  }

  @Get('me')
  @UseGuards(JwtGuard)
  async getMe(@Req() req: Request) {
    // Payload is set by JwtGuard
    const user = req.user;

    return {
      statusCode: 200,
      message: 'User info retrieved',
      data: user,
    };
  }
}
```

### 4. Update JWT Strategy

```typescript
// src/modules/auth/strategies/jwt.strategy.ts

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      // ✅ IMPORTANT: Extract token from cookies instead of Authorization header
      jwtFromRequest: ExtractJwt.fromExtractors([
        // Try Authorization header first (for testing/API calls)
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        // Then try cookies
        (req: Request) => {
          if (req && req.cookies) {
            return req.cookies['accessToken'];
          }
          return null;
        },
      ]),
      ignoreExpiration: false,
      secret: process.env.JWT_ACCESS_SECRET || 'your-secret-key',
    });
  }

  async validate(payload: any) {
    return {
      userId: payload.userId,
      organizationId: payload.organizationId,
    };
  }
}
```

### 5. Update App Module

```typescript
// src/app.module.ts

import { Module } from '@nestjs/common';
import { CookieParserModule } from '@nestjs/cookie-parser';

@Module({
  imports: [
    // ... other imports
    CookieParserModule.forRoot(),
  ],
})
export class AppModule {}
```

Add to `main.ts`:

```typescript
// src/main.ts

import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable cookies
  app.use(cookieParser());

  // Enable CORS with credentials
  app.enableCors({
    origin: [
      'http://localhost:3000', // Frontend URL
      process.env.FRONTEND_URL, // Production frontend
    ],
    credentials: true, // ✅ IMPORTANT: Allow credentials (cookies)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.listen(3001);
}

bootstrap();
```

### 6. Environment Variables

Add to `.env`:

```env
# JWT
JWT_ACCESS_SECRET=your-access-token-secret-key-here
JWT_REFRESH_SECRET=your-refresh-token-secret-key-here

# Cookies
COOKIE_DOMAIN=localhost
NODE_ENV=development

# Frontend
FRONTEND_URL=http://localhost:3000
```

---

## Frontend Authentication Flow

### 1. Sign In Flow

```typescript
// src/app/auth/sign-in/page.tsx

import { useAuthStore } from '@/lib/store';
import { apiClient } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function SignIn() {
  const router = useRouter();
  const { setUser, setOrganizations, setIsAuthenticated } = useAuthStore();

  const handleSignIn = async (email: string, password: string) => {
    try {
      const response = await apiClient.signIn({ email, password });
      // Backend sets HTTPOnly cookies automatically!

      // Store user info in Zustand (NOT tokens)
      setUser(response.data.data.user);
      setOrganizations(response.data.data.organizations);
      setIsAuthenticated(true);

      router.push('/dashboard');
    } catch (error) {
      console.error('Sign in failed:', error);
    }
  };

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      handleSignIn(
        formData.get('email') as string,
        formData.get('password') as string
      );
    }}>
      <input type="email" name="email" required />
      <input type="password" name="password" required />
      <button type="submit">Sign In</button>
    </form>
  );
}
```

### 2. Protected Route

```typescript
// src/middleware/auth.middleware.ts

import { useAuthStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function useProtectedRoute() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/sign-in');
    }
  }, [isAuthenticated, router]);

  return isAuthenticated;
}
```

### 3. Logout

```typescript
// src/app/dashboard/page.tsx

import { useAuthStore } from '@/lib/store';
import { apiClient } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const router = useRouter();
  const { logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await apiClient.logout();
      // Backend clears HTTPOnly cookies automatically!

      logout();
      router.push('/auth/sign-in');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <button onClick={handleLogout}>Logout</button>
  );
}
```

---

## Security Comparison

### Before (localStorage - VULNERABLE ❌)
```
localStorage = { accessToken: "eyJhbGc..." }
// Any XSS attack can read this:
const token = localStorage.getItem('accessToken'); // ❌ EXPOSED
```

### After (HTTPOnly cookies - SECURE ✅)
```
// Browser automatically handles:
Set-Cookie: accessToken=eyJhbGc...; HttpOnly; Secure; SameSite=Strict
// JavaScript cannot access this ✅
console.log(document.cookie); // accessToken NOT in here
```

---

## Testing with cURL

```bash
# Sign in and get cookies
curl -X POST http://localhost:3001/api/v1/auth/sign-in \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}' \
  -c cookies.txt  # Save cookies to file

# Use cookies in subsequent requests
curl http://localhost:3001/api/v1/auth/me \
  -b cookies.txt  # Use cookies from file
```

---

## Checklist

- [ ] Install dependencies (`cookie-parser`, `@nestjs/cookie-parser`)
- [ ] Update `AuthService` to use `setAuthCookies()`
- [ ] Update `AuthController` to handle refresh endpoint
- [ ] Update `JwtStrategy` to extract from cookies
- [ ] Update `AppModule` with `CookieParserModule`
- [ ] Update `main.ts` with `app.use(cookieParser())` and CORS settings
- [ ] Update `.env` with cookie domain and JWT secrets
- [ ] Test sign-in, cookie creation, and logout
- [ ] Verify HTTPOnly flag is set correctly
- [ ] Test token refresh on 401 response
- [ ] Test cross-origin requests work with credentials

---

## Debugging

### Verify HTTPOnly Cookies

In browser DevTools → Application → Cookies:
- ✅ `accessToken` should have "HttpOnly" flag checked
- ✅ `refreshToken` should have "HttpOnly" flag checked
- ✅ Both should have "Secure" flag in production

### Check Requests

In browser DevTools → Network:
- ✅ Requests to API should include `Cookie` header automatically
- ✅ No token in `Authorization` header
- ✅ Responses should include `Set-Cookie` headers

### Test in Terminal

```bash
# Check if cookies are being set
curl -v http://localhost:3001/api/v1/auth/sign-in \\
  -X POST \\
  -H "Content-Type: application/json" \\
  -d '{"email":"test@example.com","password":"password"}'

# Look for "Set-Cookie" headers in response
```

---

## Common Issues

### CORS Error with Credentials
**Problem:** `Response to preflight request doesn't have required access-control-allow-credentials header`

**Solution:** Add `credentials: true` to CORS config in `main.ts`

### Cookies Not Being Sent
**Problem:** Frontend requests don't include cookies

**Solution:** 
1. Check `withCredentials: true` in axios (✅ already done)
2. Check CORS allows credentials
3. Check cookie domain matches

### Token Not Refreshing
**Problem:** Getting 401, but refresh not working

**Solution:**
1. Check `refreshToken` cookie exists
2. Check JWT_REFRESH_SECRET in .env
3. Check refresh endpoint returns 200 and sets new cookie

---

## References

- [Passport JWT Strategy](https://docs.nestjs.com/recipes/passport#jwt-authentication)
- [HTTP Only Cookies](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Cookie Security Attributes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie)
