import { Controller, Post, Body, UseGuards, Request, Get, Response } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { SignUpDto, SignInDto, CreateOrganizationDto } from './dto/auth.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '@common/guards/optional-jwt-auth.guard';

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private authService: AuthService) {}

  private setAuthCookies(response: any, accessToken: string, refreshToken: string) {
    const isProduction = process.env.NODE_ENV === 'production';
    
    response.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: '/',
    });

    response.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });
  }

  @Post('sign-up')
  @ApiOperation({ summary: 'User registration', description: 'Create a new user account' })
  @ApiBody({ type: SignUpDto })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async signUp(@Body() signUpDto: SignUpDto, @Response() response: any) {
    const result = await this.authService.signUp(signUpDto);
    this.setAuthCookies(response, result.accessToken, result.refreshToken);
    
    return response.json({
      user: result.user,
      accessToken: result.accessToken,
      organizations: [],
    });
  }

  @Post('sign-in')
  @ApiOperation({ summary: 'User login', description: 'Authenticate user and return JWT token' })
  @ApiBody({ type: SignInDto })
  @ApiResponse({ status: 200, description: 'Login successful, returns JWT token' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async signIn(@Body() signInDto: SignInDto, @Response() response: any) {
    const result = await this.authService.signIn(signInDto);
    this.setAuthCookies(response, result.accessToken, result.refreshToken);

    // Fetch user organizations
    const organizations = await this.authService.getUserOrganizations(result.user.id);

    return response.json({
      user: result.user,
      accessToken: result.accessToken,
      organizations,
    });
  }

  @Post('sign-up-with-org')
  @ApiOperation({ summary: 'Register and create organization', description: 'Create a new user account along with an organization' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        signUp: { $ref: '#/components/schemas/SignUpDto' },
        organization: { $ref: '#/components/schemas/CreateOrganizationDto' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'User and organization created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async signUpWithOrganization(
    @Body('signUp') signUpDto: SignUpDto,
    @Body('organization') orgDto: CreateOrganizationDto,
    @Response() response: any,
  ) {
    const result = await this.authService.signUpWithOrganization(signUpDto, orgDto);
    this.setAuthCookies(response, result.accessToken, result.refreshToken);

    return response.json({
      user: result.user,
      organization: result.organization,
      accessToken: result.accessToken,
    });
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token', description: 'Get a new access token using the refresh token' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@Request() req: any, @Response() response: any) {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      throw new Error('Unauthorized');
    }

    const result = await this.authService.refreshToken(refreshToken);
    this.setAuthCookies(response, result.accessToken, result.refreshToken);

    return response.json({
      accessToken: result.accessToken,
      message: 'Token refreshed successfully',
    });
  }

  @Post('logout')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'User logout', description: 'Logout the current user' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async logout(@Request() req: any, @Response() response: any) {
    // User auth is optional - req.user might be null
    // The httpOnly cookies are automatically cleared by the browser
    // We just need to clean up any server-side session state
    
    if (req.user?.sub) {
      const token = req.cookies?.accessToken || req.headers.authorization?.replace('Bearer ', '');
      await this.authService.logout(req.user.sub, token);
    }
    
    // Clear cookies
    response.clearCookie('accessToken', { path: '/' });
    response.clearCookie('refreshToken', { path: '/' });

    return response.json({ message: 'Logged out successfully' });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get current user', description: 'Retrieve information about the authenticated user' })
  @ApiResponse({ status: 200, description: 'Current user information' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMe(@Request() req: any) {
    return this.authService.getFullUser(req.user.sub);
  }
}
