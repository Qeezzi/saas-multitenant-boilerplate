import { Body, Controller, Post, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TokensDto } from './dto/tokens.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.auth.register(dto.email, dto.password);
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { accessToken, refreshToken } = await this.auth.login(
      dto.email,
      dto.password,
    );
    this.setRefreshCookie(res, refreshToken);
    const body: TokensDto = { accessToken };
    return body;
  }

  @Post('refresh')
  async refresh(@Res({ passthrough: true }) res: Response) {
    const cookieName = this.config.getOrThrow<string>('COOKIE_REFRESH_NAME');
    const raw = res.req.cookies?.[cookieName];
    const { accessToken, refreshToken } = await this.auth.refresh(raw);
    this.setRefreshCookie(res, refreshToken);
    const body: TokensDto = { accessToken };
    return body;
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    const cookieName = this.config.getOrThrow<string>('COOKIE_REFRESH_NAME');
    const raw = res.req.cookies?.[cookieName];
    if (raw) await this.auth.logout(raw);
    res.clearCookie(cookieName);
    return { ok: true };
  }

  private setRefreshCookie(res: Response, refreshToken: string) {
    const cookieName = this.config.getOrThrow<string>('COOKIE_REFRESH_NAME');
    const secure = this.config.getOrThrow<boolean>('COOKIE_SECURE');
    res.cookie(cookieName, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/auth',
    });
  }
}

