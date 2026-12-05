import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto, RegisterDto, AuthResponseDto } from './dto/auth.dto';
import { JwtPayload } from './types/jwt-payload.type';
import { InvalidCredentialsException, AccountLockedException, TokenRevokedException } from '../../common/exceptions/business-exceptions';
import { Role } from '../../common/guards/roles.enum';

const BCRYPT_SALT_ROUNDS = 12;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    if (dto.honeypot) throw new InvalidCredentialsException();
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) throw new InvalidCredentialsException();

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = await this.prisma.$transaction(async (tx: any) => {
      const newUser = await tx.user.create({ data: { email: dto.email.toLowerCase(), passwordHash, role: dto.role } });
      if (dto.role === Role.SELLER) await tx.seller.create({ data: { userId: newUser.id, brandName: 'New Brand' } });
      else if (dto.role === Role.FRANCHISEE) await tx.franchisee.create({ data: { userId: newUser.id, city: 'Unknown', companyName: 'New Company' } });
      return newUser;
    });
    this.logger.log(`User registered: role=${dto.role}, id=${user.id}`);
    return this.generateTokenPair(user.id, user.role);
  }

  async login(dto: LoginDto, ipAddress: string): Promise<AuthResponseDto> {
    if (dto.honeypot) throw new InvalidCredentialsException();
    const email = dto.email.toLowerCase();
    await this.checkLockout(email, ipAddress);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) { await this.recordFailedAttempt(email, ipAddress); throw new InvalidCredentialsException(); }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) { await this.recordFailedAttempt(email, ipAddress); throw new InvalidCredentialsException(); }
    if (!user.isActive) throw new InvalidCredentialsException();
    await this.prisma.loginAttempt.create({ data: { email, ipAddress, isSuccessful: true } });
    return this.generateTokenPair(user.id, user.role);
  }

  async refreshTokens(refreshToken: string): Promise<AuthResponseDto> {
    const stored = await this.prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!stored || stored.isRevoked) {
      if (stored?.isRevoked) await this.prisma.refreshToken.updateMany({ where: { familyId: stored.familyId }, data: { isRevoked: true } });
      throw new TokenRevokedException();
    }
    if (new Date() > stored.expiresAt) {
      await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { isRevoked: true } });
      throw new TokenRevokedException();
    }
    const user = await this.prisma.user.findUnique({ where: { id: stored.userId } });
    if (!user || !user.isActive) throw new TokenRevokedException();
    await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { isRevoked: true } });
    return this.generateTokenPair(user.id, user.role);
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { userId, isRevoked: false }, data: { isRevoked: true } });
  }

  private async generateTokenPair(userId: string, role: Role): Promise<AuthResponseDto> {
    let entityId: string | undefined;
    if (role === Role.SELLER) { const s = await this.prisma.seller.findUnique({ where: { userId } }); entityId = s?.id; }
    else if (role === Role.FRANCHISEE) { const f = await this.prisma.franchisee.findUnique({ where: { userId } }); entityId = f?.id; }

    const payload: JwtPayload = { sub: userId, role, entityId };
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRATION', '15m'),
    });

    const refreshTokenValue = randomUUID();
    const familyId = randomUUID();
    await this.prisma.refreshToken.create({
      data: { token: refreshTokenValue, userId, familyId, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
    });
    return { accessToken, expiresIn: 900 };
  }

  private async checkLockout(email: string, ipAddress: string): Promise<void> {
    const lockoutTime = new Date(Date.now() - LOCKOUT_DURATION_MINUTES * 60 * 1000);
    const byEmail = await this.prisma.loginAttempt.count({ where: { email, isSuccessful: false, attemptedAt: { gte: lockoutTime } } });
    const byIp = await this.prisma.loginAttempt.count({ where: { ipAddress, isSuccessful: false, attemptedAt: { gte: lockoutTime } } });
    if (byEmail >= MAX_LOGIN_ATTEMPTS || byIp >= MAX_LOGIN_ATTEMPTS) throw new AccountLockedException(LOCKOUT_DURATION_MINUTES);
  }

  private async recordFailedAttempt(email: string, ipAddress: string): Promise<void> {
    await this.prisma.loginAttempt.create({ data: { email, ipAddress, isSuccessful: false } });
  }
}
