import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateScanDto, ScanFilterDto } from './dto/create-scan.dto';

@Injectable()
export class ScansService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateScanDto) {
    const slot = await this.prisma.slot.findUnique({ where: { id: dto.slotId } });
    if (!slot) throw new NotFoundException('Слот не найден');

    return this.prisma.scan.create({
      data: {
        slotId: dto.slotId,
        productId: dto.productId || null,
        utmSource: dto.utmSource || 'qr_code',
        utmShelf: dto.utmShelf || slot.number,
        converted: false,
      },
    });
  }

  private buildDateFilter(startDate?: string, endDate?: string) {
    const filter: any = {};
    if (startDate) filter.gte = new Date(startDate);
    if (endDate) filter.lte = new Date(endDate);
    return Object.keys(filter).length > 0 ? filter : undefined;
  }

  async getStatsBySlot(slotId: string, filter?: ScanFilterDto) {
    const dateFilter = this.buildDateFilter(filter?.startDate, filter?.endDate);
    const where = dateFilter ? { slotId, scannedAt: dateFilter } : { slotId };

    const scans = await this.prisma.scan.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, promoCode: true } },
      },
      orderBy: { scannedAt: 'desc' },
    });

    const totalScans = scans.length;
    const today = new Date().toISOString().split('T')[0];
    const todayScans = scans.filter(s => s.scannedAt.toISOString().startsWith(today)).length;

    const scansByDay: Record<string, number> = {};
    scans.forEach(scan => {
      const day = scan.scannedAt.toISOString().split('T')[0];
      scansByDay[day] = (scansByDay[day] || 0) + 1;
    });

    return {
      totalScans,
      todayScans,
      period: { startDate: filter?.startDate, endDate: filter?.endDate },
      scansByDay: Object.entries(scansByDay)
        .map(([day, count]) => ({ day, count }))
        .sort((a, b) => b.day.localeCompare(a.day)),
      scans,
    };
  }

  async getStatsBySeller(sellerId: string, filter?: ScanFilterDto) {
    const bookings = await this.prisma.booking.findMany({
      where: { sellerId },
      include: { slot: true },
    });

    const slotIds = bookings.map(b => b.slotId).filter((id): id is string => id !== null);
    const dateFilter = this.buildDateFilter(filter?.startDate, filter?.endDate);
    const where = dateFilter
      ? { slotId: { in: slotIds }, scannedAt: dateFilter }
      : { slotId: { in: slotIds } };

    const scans = await this.prisma.scan.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, promoCode: true } },
        slot: { select: { id: true, number: true } },
      },
      orderBy: { scannedAt: 'desc' },
    });

    const totalScans = scans.length;
    const today = new Date().toISOString().split('T')[0];
    const todayScans = scans.filter(s => s.scannedAt.toISOString().startsWith(today)).length;

    const scansByProduct: Record<string, { name: string; count: number; scans: any[] }> = {};
    scans.forEach(scan => {
      const key = scan.productId || 'unknown';
      if (!scansByProduct[key]) {
        scansByProduct[key] = { name: scan.product?.name || 'Неизвестный товар', count: 0, scans: [] };
      }
      scansByProduct[key].count++;
      scansByProduct[key].scans.push(scan);
    });

    const scansByDay: Record<string, number> = {};
    scans.forEach(scan => {
      const day = scan.scannedAt.toISOString().split('T')[0];
      scansByDay[day] = (scansByDay[day] || 0) + 1;
    });

    return {
      totalScans,
      todayScans,
      totalBookings: bookings.length,
      activeBookings: bookings.filter(b => b.status === 'PENDING' || b.status === 'ACTIVE').length,
      period: { startDate: filter?.startDate, endDate: filter?.endDate },
      scansByDay: Object.entries(scansByDay)
        .map(([day, count]) => ({ day, count }))
        .sort((a, b) => b.day.localeCompare(a.day)),
      scansByProduct: Object.entries(scansByProduct).map(([id, data]) => ({ id, ...data })),
      recentScans: scans.slice(0, 20),
    };
  }

  async getStatsByPoint(pointId: string, filter?: ScanFilterDto) {
    const slots = await this.prisma.slot.findMany({ where: { pointId } });
    const slotIds = slots.map(s => s.id);
    const dateFilter = this.buildDateFilter(filter?.startDate, filter?.endDate);
    const where = dateFilter
      ? { slotId: { in: slotIds }, scannedAt: dateFilter }
      : { slotId: { in: slotIds } };

    const scans = await this.prisma.scan.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, promoCode: true } },
        slot: { select: { id: true, number: true } },
      },
      orderBy: { scannedAt: 'desc' },
    });

    const totalScans = scans.length;
    const today = new Date().toISOString().split('T')[0];
    const todayScans = scans.filter(s => s.scannedAt.toISOString().startsWith(today)).length;

    const scansBySlot: Record<string, { number: string; count: number }> = {};
    scans.forEach(scan => {
      const key = scan.slotId;
      if (!scansBySlot[key]) {
        scansBySlot[key] = { number: scan.slot?.number || '?', count: 0 };
      }
      scansBySlot[key].count++;
    });

    const scansByDay: Record<string, number> = {};
    scans.forEach(scan => {
      const day = scan.scannedAt.toISOString().split('T')[0];
      scansByDay[day] = (scansByDay[day] || 0) + 1;
    });

    return {
      totalScans,
      todayScans,
      totalSlots: slots.length,
      occupiedSlots: slots.filter(s => s.status !== 'FREE').length,
      period: { startDate: filter?.startDate, endDate: filter?.endDate },
      scansByDay: Object.entries(scansByDay)
        .map(([day, count]) => ({ day, count }))
        .sort((a, b) => b.day.localeCompare(a.day)),
      scansBySlot: Object.entries(scansBySlot).map(([id, data]) => ({ id, ...data })),
      recentScans: scans.slice(0, 20),
    };
  }
}
