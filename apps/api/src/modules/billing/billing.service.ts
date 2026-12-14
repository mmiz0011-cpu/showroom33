import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  BillingCalculationError,
  QuoteRequest,
  RateSnapshot,
  SlotTypeCode,
  computeQuote,
} from './billing.calculator';
import { QuoteRequestDto } from './dto/quote-request.dto';

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async quote(dto: QuoteRequestDto) {
    const [rates, config] = await Promise.all([
      this.prisma.slotRate.findMany({ include: { slotType: true } }),
      this.prisma.billingConfig.findUnique({ where: { id: 'global' } }),
    ]);

    if (!config) {
      throw new BadRequestException('Глобальные настройки биллинга не найдены');
    }

    const snapshots: RateSnapshot[] = rates.map((r) => ({
      slotTypeCode: r.slotType.code as SlotTypeCode,
      durationWeeks: r.durationWeeks,
      basePrice: Number(r.basePrice),
      overSizeSurcharge: Number(r.overSizeSurcharge),
      demoPrice: r.demoPrice === null ? null : Number(r.demoPrice),
      demoAllowed: r.slotType.demoAllowed,
    }));

    const req: QuoteRequest = { durationWeeks: dto.durationWeeks, items: dto.items };

    try {
      return computeQuote(req, snapshots, { baseSizeN: config.baseSizeN });
    } catch (e) {
      if (e instanceof BillingCalculationError) {
        throw new BadRequestException(e.message);
      }
      throw e;
    }
  }
}
