import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateSlotTypeDto } from './dto/update-slot-type.dto';
import { UpdateSlotRateDto } from './dto/update-slot-rate.dto';
import { UpdateBillingConfigDto } from './dto/update-billing-config.dto';
import { CreateSizeValueDto } from './dto/create-size-value.dto';

@Injectable()
export class AdminSettingsService {
  constructor(private prisma: PrismaService) {}

  async getSlotTypes() {
    return this.prisma.slotType.findMany({
      include: { rates: true },
      orderBy: { code: 'asc' },
    });
  }

  async updateSlotType(id: string, dto: UpdateSlotTypeDto) {
    const slotType = await this.prisma.slotType.findUnique({ where: { id } });
    if (!slotType) throw new NotFoundException('Тип слота не найден');
    
    return this.prisma.slotType.update({
      where: { id },
      data: {
        demoAllowed: dto.demoAllowed,
        isActive: dto.isActive,
      },
    });
  }

  async getSlotRates() {
    return this.prisma.slotRate.findMany({
      include: { slotType: true },
      orderBy: [{ slotType: { code: 'asc' } }, { durationWeeks: 'asc' }],
    });
  }

  async updateSlotRate(id: string, dto: UpdateSlotRateDto) {
    const rate = await this.prisma.slotRate.findUnique({ where: { id } });
    if (!rate) throw new NotFoundException('Ставка не найдена');

    return this.prisma.slotRate.update({
      where: { id },
      data: {
        basePrice: dto.basePrice,
        overSizeSurcharge: dto.overSizeSurcharge,
        demoPrice: dto.demoPrice,
      },
    });
  }

  async getBillingConfig() {
    const config = await this.prisma.billingConfig.findFirst();
    if (!config) {
      return this.prisma.billingConfig.create({
        data: {
          baseSizeN: 5,
          storagePricePerWeek: 100,
          initialDemoQuota: 3,
          demoCooldownDays: 30,
        },
      });
    }
    return config;
  }

  async updateBillingConfig(dto: UpdateBillingConfigDto) {
    const config = await this.prisma.billingConfig.findFirst();
    if (!config) {
      return this.prisma.billingConfig.create({
        data: dto,
      });
    }
    return this.prisma.billingConfig.update({
      where: { id: config.id },
      data: dto,
    });
  }

  async getSizeValues() {
    return this.prisma.sizeValue.findMany({
      orderBy: { sort: 'asc' },
    });
  }

  async createSizeValue(dto: CreateSizeValueDto) {
    const existing = await this.prisma.sizeValue.findUnique({
      where: { label: dto.label },
    });
    if (existing) {
      throw new NotFoundException('Такой размер уже существует');
    }
    return this.prisma.sizeValue.create({
      data: dto,
    });
  }

  async deleteSizeValue(id: string) {
    const sizeValue = await this.prisma.sizeValue.findUnique({ where: { id } });
    if (!sizeValue) throw new NotFoundException('Размер не найден');
    
    await this.prisma.sizeValue.delete({ where: { id } });
    return { deleted: true };
  }
}
