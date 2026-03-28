import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { hashPassword, verifyPassword } from '../../common/auth/password';
import { hashRefreshToken } from '../../common/auth/token-hash';

type Tokens = { accessToken: string; refreshToken: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(email: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ForbiddenException('Email already registered');

    const passwordHash = await hashPassword(password);
    const user = await this.prisma.user.create({
      data: { email, password: passwordHash },
      select: { id: true, email: true },
    });

    return user;
  }

  async login(email: string, password: string): Promise<Tokens> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await verifyPassword(password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user.id, user.email);
  }

  async refresh(rawRefreshToken: string): Promise<Tokens> {
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    if (!token) throw new UnauthorizedException('Invalid refresh token');
    if (token.revokedAt) throw new UnauthorizedException('Refresh token revoked');
    if (token.expiresAt.getTime() <= Date.now())
      throw new UnauthorizedException('Refresh token expired');

    const user = await this.prisma.user.findUnique({
      where: { id: token.userId },
      select: { id: true, email: true },
    });
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    const { accessToken, refreshToken } = await this.issueTokens(
      user.id,
      user.email,
    );

    const newHash = hashRefreshToken(refreshToken);
    const newToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: newHash },
      select: { id: true },
    });
    await this.prisma.refreshToken.update({
      where: { id: token.id },
      data: {
        revokedAt: new Date(),
        replacedByTokenId: newToken?.id ?? null,
      },
    });

    return { accessToken, refreshToken };
  }

  async logout(rawRefreshToken: string) {
    const tokenHash = hashRefreshToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(userId: string, email: string): Promise<Tokens> {
    const accessTtl = this.config.getOrThrow<number>('JWT_ACCESS_TTL_SECONDS');
    const refreshTtl = this.config.getOrThrow<number>('JWT_REFRESH_TTL_SECONDS');

    const accessToken = await this.jwt.signAsync(
      { sub: userId, email },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: `${accessTtl}s`,
      },
    );

    const refreshToken = randomBytes(48).toString('base64url');
    const tokenHash = hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + refreshTtl * 1000);

    try {
      await this.prisma.refreshToken.create({
        data: {
          userId,
          tokenHash,
          expiresAt,
        },
      });
    } catch {
      throw new UnauthorizedException('Could not issue refresh token');
    }

    return { accessToken, refreshToken };
  }
}

