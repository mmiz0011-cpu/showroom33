import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        seller: { select: { id: true, brandName: true } },
        franchisee: { select: { id: true, companyName: true, city: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toggleUserActive(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    if (user.role === 'ADMIN') throw new ForbiddenException('Нельзя заблокировать администратора');

    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
    });
  }

  async getPlatformStats() {
    const [totalUsers, totalSellers, totalFranchisees, totalProducts, totalBookings, totalScans, revenue] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.seller.count(),
      this.prisma.franchisee.count(),
      this.prisma.product.count(),
      this.prisma.booking.count(),
      this.prisma.scan.count(),
      this.prisma.booking.aggregate({ _sum: { totalAmount: true } }),
    ]);

    return {
      totalUsers,
      totalSellers,
      totalFranchisees,
      totalProducts,
      totalBookings,
      totalScans,
      totalRevenue: revenue._sum.totalAmount || 0,
    };
  }

  async createFranchiseeWithPoint(dto: { email: string; password: string; companyName: string; city: string; tcName: string; address: string }) {
    const bcrypt = require('bcrypt');
    const hash = await bcrypt.hash(dto.password, 10);

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: dto.email, passwordHash: hash, role: 'FRANCHISEE', isActive: true },
      });

      const franchisee = await tx.franchisee.create({
        data: { userId: user.id, companyName: dto.companyName, city: dto.city },
      });

      const point = await tx.point.create({
        data: { franchiseeId: franchisee.id, tcName: dto.tcName, address: dto.address, isActive: true },
      });

      return { user, franchisee, point };
    });
  }

  async getTariffs() {
    return this.prisma.tariff.findMany({ orderBy: { price: 'asc' } });
  }

  async createTariff(dto: { name: string; description?: string; durationDays: number; price: number; slotsCount: number }) {
    return this.prisma.tariff.create({ data: { ...dto, isActive: true } });
  }

  async toggleTariffActive(tariffId: string) {
    const tariff = await this.prisma.tariff.findUnique({ where: { id: tariffId } });
    if (!tariff) throw new NotFoundException('Тариф не найден');
    return this.prisma.tariff.update({
      where: { id: tariffId },
      data: { isActive: !tariff.isActive },
    });
  }
}
