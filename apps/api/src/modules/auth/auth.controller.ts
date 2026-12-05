import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards, Req, Logger } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto, RefreshTokenDto, AuthResponseDto } from './dto/auth.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from './types/jwt-payload.type';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { ttl: 3600000, limit: 3 } })
  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<AuthResponseDto> { return this.authService.register(dto); }

  @Throttle({ default: { ttl: 300000, limit: 5 } })
  @Post('login') @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Req() req: Request): Promise<AuthResponseDto> {
    return this.authService.login(dto, req.ip || '127.0.0.1');
  }

  @Post('refresh') @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto): Promise<AuthResponseDto> { return this.authService.refreshTokens(dto.refreshToken); }

  @UseGuards(JwtAuthGuard)
  @Post('logout') @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: JwtPayload): Promise<{ message: string }> {
    await this.authService.logout(user.sub);
    return { message: 'Logged out' };
  }
}
