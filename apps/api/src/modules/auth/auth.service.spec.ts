import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '../../common/guards/roles.enum';
import { InvalidCredentialsException, AccountLockedException } from '../../common/exceptions/business-exceptions';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockPrisma: Record<string, any> = {
  user: { findUnique: jest.fn(), create: jest.fn() },
  seller: { findUnique: jest.fn(), create: jest.fn() },
  franchisee: { findUnique: jest.fn(), create: jest.fn() },
  refreshToken: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  loginAttempt: { count: jest.fn(), create: jest.fn() },
  $transaction: jest.fn(),
};
mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockPrisma));

const mockJwtService = { sign: jest.fn().mockReturnValue('mock-token'), verify: jest.fn() };
const mockConfigService = {
  get: jest.fn((key: string, def?: string) => {
    const c: Record<string, string> = { JWT_ACCESS_SECRET: 'test-secret-key-min-32-chars-long!!', JWT_ACCESS_EXPIRATION: '15m', JWT_REFRESH_EXPIRATION: '7d' };
    return c[key] || def;
  }),
};

describe('AuthService', () => {
  let service: AuthService;
  beforeEach(async () => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockPrisma));
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService, { provide: PrismaService, useValue: mockPrisma }, { provide: JwtService, useValue: mockJwtService }, { provide: ConfigService, useValue: mockConfigService }],
    }).compile();
    service = module.get<AuthService>(AuthService);
  });

  it('should register a seller', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({ id: 'u1', email: 't@t.com', role: Role.SELLER });
    mockPrisma.seller.findUnique.mockResolvedValue({ id: 's1' });
    const result = await service.register({ email: 't@t.com', password: 'Test1234', role: Role.SELLER });
    expect(result).toHaveProperty('accessToken');
  });

  it('should reject honeypot', async () => {
    await expect(service.register({ email: 't@t.com', password: 'Test1234', role: Role.SELLER, honeypot: 'bot' })).rejects.toThrow(InvalidCredentialsException);
  });

  it('should lock after 5 failed attempts', async () => {
    mockPrisma.loginAttempt.count.mockResolvedValue(5);
    await expect(service.login({ email: 't@t.com', password: 'wrong' }, '127.0.0.1')).rejects.toThrow(AccountLockedException);
  });

  it('should use bcrypt with cost 12', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({ id: 'u1', role: Role.SELLER });
    mockPrisma.seller.findUnique.mockResolvedValue({ id: 's1' });
    const spy = jest.spyOn(bcrypt, 'hash');
    await service.register({ email: 't@t.com', password: 'Test1234', role: Role.SELLER });
    expect(spy).toHaveBeenCalledWith(expect.any(String), 12);
  });
});
