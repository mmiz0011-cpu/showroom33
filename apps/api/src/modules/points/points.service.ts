import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePointDto } from './dto/create-point.dto';
import { UpdatePointDto } from './dto/update-point.dto';

@Injectable()
export class PointsService {
  constructor(private prisma: PrismaService) {}

  async create(franchiseeId: string, dto: CreatePointDto) {
    const existing = await this.prisma.point.findUnique({ where: { franchiseeId } });
    if (existing) throw new ForbiddenException('У этого франчайзи уже есть точка');

    return this.prisma.point.create({
      data: { ...dto, franchiseeId, isActive: true },
    });
  }

  async findOne(franchiseeId: string) {
    const point = await this.prisma.point.findUnique({
      where: { franchiseeId },
      include: {
        slots: {
          orderBy: { number: 'asc' },
          include: {
            currentBooking: {
              include: {
                product: true,
                seller: { include: { user: true } },
                tariff: true,
              },
            },
          },
        },
      },
    });

    if (!point) throw new NotFoundException('Точка не найдена');
    return point;
  }

  async update(id: string, franchiseeId: string, dto: UpdatePointDto) {
    const point = await this.prisma.point.findUnique({ where: { id } });
    if (!point) throw new NotFoundException('Точка не найдена');
    if (point.franchiseeId !== franchiseeId) throw new ForbiddenException('Нет доступа к этой точке');

    return this.prisma.point.update({ where: { id }, data: dto });
  }
}
