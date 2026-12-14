import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  private async getOrCreateDefaultTariff() {
    let tariff = await this.prisma.tariff.findFirst({
      where: { name: 'Стандартный тариф', isActive: true },
    });

    if (!tariff) {
      tariff = await this.prisma.tariff.create({
        data: {
          name: 'Стандартный тариф',
          description: 'Тариф по умолчанию — 10 дней, 1 слот',
          durationDays: 10,
          price: 5000,
          slotsCount: 1,
          isActive: true,
        },
      });
    }

    return tariff;
  }

  async create(sellerId: string, dto: CreateBookingDto) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException('Товар не найден');
    if (product.sellerId !== sellerId) throw new ForbiddenException('Товар не принадлежит этому селлеру');
    if (product.status !== 'DRAFT') throw new BadRequestException('Можно бронировать только черновик товара');

    const slot = await this.prisma.slot.findUnique({ where: { id: dto.slotId }, include: { point: true } });
    if (!slot) throw new NotFoundException('Слот не найден');
    if (slot.status !== 'FREE') throw new ConflictException(`Слот ${slot.number} уже занят (статус: ${slot.status})`);

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (startDate >= endDate) throw new BadRequestException('Дата начала должна быть раньше даты окончания');
    if (startDate < new Date()) throw new BadRequestException('Дата начала не может быть в прошлом');

    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    if (days > 21) throw new BadRequestException('Максимальный срок аренды — 3 недели');

    const tariff = await this.getOrCreateDefaultTariff();

    // Транзакция: бронь + перевод товара в SUBMITTED + слот в RESERVED
    const [booking] = await this.prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          slotId: dto.slotId,
          productId: dto.productId,
          sellerId,
          tariffId: tariff.id,
          startDate,
          endDate,
          totalAmount: tariff.price,
          status: 'PENDING',
        },
      });

      await tx.slot.update({
        where: { id: dto.slotId },
        data: { status: 'RESERVED', currentBookingId: created.id },
      });

      // Товар уходит на модерацию к франчайзи
      await tx.product.update({
        where: { id: dto.productId },
        data: { status: 'SUBMITTED' },
      });

      return [created];
    });

    return booking;
  }

  async findAllBySeller(sellerId: string) {
    return this.prisma.booking.findMany({
      where: { sellerId },
      include: { slot: true, product: true, tariff: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async cancel(bookingId: string, sellerId: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Бронирование не найдено');
    if (booking.sellerId !== sellerId) throw new ForbiddenException('Нет доступа к этому бронированию');
    if (booking.status !== 'PENDING') throw new BadRequestException('Можно отменить только бронирование в статусе PENDING');

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({ where: { id: bookingId }, data: { status: 'CANCELLED' } });
      if (booking.slotId) {
        await tx.slot.update({
          where: { id: booking.slotId },
          data: { status: 'FREE', currentBookingId: null },
        });
      }
      // Возвращаем товар в черновик
      await tx.product.update({
        where: { id: booking.productId },
        data: { status: 'DRAFT' },
      });
    });

    return { message: 'Бронирование отменено' };
  }
}
