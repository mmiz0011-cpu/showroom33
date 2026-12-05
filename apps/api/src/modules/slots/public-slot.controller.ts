import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Controller('slots')
export class PublicSlotController {
  constructor(private prisma: PrismaService) {}

  @Get(':id/public')
  async getPublicSlot(@Param('id') id: string) {
    const slot = await this.prisma.slot.findUnique({
      where: { id },
      include: {
        point: { select: { id: true, address: true, tcName: true } },
        currentBooking: {
          include: {
            product: true,
            seller: { include: { user: { select: { email: true } } } },
            tariff: true,
          },
        },
      },
    });

    if (!slot) {
      throw new NotFoundException('Слот не найден');
    }

    return slot;
  }
}
