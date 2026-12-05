import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSlotDto } from './dto/create-slot.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { SlotStatus } from '@prisma/client';

@Injectable()
export class SlotsService {
  constructor(private prisma: PrismaService) {}

  async create(pointId: string, franchiseeId: string, dto: CreateSlotDto) {
    const point = await this.prisma.point.findUnique({ where: { id: pointId } });

    if (!point) throw new NotFoundException('Точка не найдена');
    if (point.franchiseeId !== franchiseeId) throw new ForbiddenException('Нет доступа к этой точке');

    try {
      return await this.prisma.slot.create({
        data: { ...dto, pointId, zone: dto.zone || 'STANDARD', status: 'FREE' },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new ConflictException(`Слот с номером ${dto.number} уже существует в этой точке`);
      }
      throw err;
    }
  }

  async findAllByPoint(pointId: string, franchiseeId: string) {
    const point = await this.prisma.point.findUnique({ where: { id: pointId } });

    if (!point) throw new NotFoundException('Точка не найдена');
    if (point.franchiseeId !== franchiseeId) throw new ForbiddenException('Нет доступа к этой точке');

    return this.prisma.slot.findMany({
      where: { pointId },
      include: { point: { select: { address: true, tcName: true } } },
      orderBy: { number: 'asc' },
    });
  }

  async findAllFree() {
    return this.prisma.slot.findMany({
      where: { status: 'FREE' },
      include: {
        point: { select: { id: true, address: true, tcName: true } },
      },
      orderBy: [{ point: { tcName: 'asc' } }, { number: 'asc' }],
    });
  }

  async updateStatus(slotId: string, franchiseeId: string, status: string) {
    const slot = await this.prisma.slot.findUnique({ where: { id: slotId }, include: { point: true } });

    if (!slot) throw new NotFoundException('Слот не найден');
    if (slot.point.franchiseeId !== franchiseeId) throw new ForbiddenException('Нет доступа к этому слоту');

    return this.prisma.slot.update({
      where: { id: slotId },
      data: { status: status as SlotStatus },
    });
  }
}
