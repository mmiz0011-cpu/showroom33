import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ResourceNotFoundException } from '../../common/exceptions/business-exceptions';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, role: true, isActive: true, createdAt: true,
        seller: { select: { id: true, brandName: true, balance: true } },
        franchisee: { select: { id: true, city: true, companyName: true } },
      },
    });
    if (!user) throw new ResourceNotFoundException('User', userId);
    return {
      ...user,
      seller: user.seller ? { ...user.seller, balance: Number(user.seller.balance) } : null,
    };
  }
}
