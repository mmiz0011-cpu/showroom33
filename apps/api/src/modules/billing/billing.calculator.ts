import { Category, PlacementMode } from '@prisma/client';

export type SlotTypeCode = 'HANGER' | 'SHOE_SHELF' | 'SHOWCASE';

export interface RateSnapshot {
  slotTypeCode: SlotTypeCode;
  durationWeeks: number;
  basePrice: number;
  overSizeSurcharge: number;
  demoPrice: number | null;
  demoAllowed: boolean;
}

export interface BillingConfigSnapshot {
  baseSizeN: number;
}

export interface QuoteItemInput {
  category: Category;
  placementMode: PlacementMode;
  slotTypeCode: SlotTypeCode;
  sizesCount: number;
  sizeLabels?: string[];
}

export interface QuoteRequest {
  durationWeeks: number;
  items: QuoteItemInput[];
}

export interface QuoteLine {
  slotTypeCode: SlotTypeCode;
  sizeLabel: string | null;
  isOverSize: boolean;
  isDemo: boolean;
  baseAmount: number;
  surchargeAmount: number;
  lineTotal: number;
}

export interface QuoteResult {
  lines: QuoteLine[];
  total: number;
}

export class BillingCalculationError extends Error {}

/**
 * Чистая функция расчёта сметы размещения.
 * Формула (зафиксирована с владельцем продукта):
 *  - FULL_GRID: первые min(K, N) размеров по basePrice;
 *    каждый размер сверх N по basePrice + overSizeSurcharge;
 *  - DEMO: один слот по demoPrice, только 2 недели, только CLOTHING/SHOES;
 *  - итог = сумма строк.
 * Все суммы передаются извне (ставки из админки), в коде цен нет.
 */
export function computeQuote(
  req: QuoteRequest,
  rates: RateSnapshot[],
  config: BillingConfigSnapshot,
): QuoteResult {
  if (req.durationWeeks !== 2 && req.durationWeeks !== 4) {
    throw new BillingCalculationError('Срок размещения должен быть 2 или 4 недели');
  }

  const lines: QuoteLine[] = [];

  for (const item of req.items) {
    const rate = rates.find(
      (r) => r.slotTypeCode === item.slotTypeCode && r.durationWeeks === req.durationWeeks,
    );
    if (!rate) {
      throw new BillingCalculationError(
        `Нет ставки для типа слота ${item.slotTypeCode} на срок ${req.durationWeeks} нед.`,
      );
    }

    if (item.placementMode === 'DEMO') {
      if (item.category === 'PERFUME') {
        throw new BillingCalculationError('Демо-размещение недоступно для косметики и парфюма');
      }
      if (req.durationWeeks !== 2) {
        throw new BillingCalculationError('Демо-размещение доступно только на срок 2 недели');
      }
      if (!rate.demoAllowed || rate.demoPrice === null) {
        throw new BillingCalculationError(`Демо-размещение недоступно для типа слота ${item.slotTypeCode}`);
      }
      lines.push({
        slotTypeCode: item.slotTypeCode,
        sizeLabel: item.sizeLabels?.[0] ?? null,
        isOverSize: false,
        isDemo: true,
        baseAmount: rate.demoPrice,
        surchargeAmount: 0,
        lineTotal: rate.demoPrice,
      });
      continue;
    }

    if (!Number.isInteger(item.sizesCount) || item.sizesCount < 1) {
      throw new BillingCalculationError('Количество размеров должно быть целым числом >= 1');
    }

    const baseCount = Math.min(item.sizesCount, config.baseSizeN);
    const overCount = Math.max(item.sizesCount - config.baseSizeN, 0);

    for (let i = 0; i < baseCount; i++) {
      lines.push({
        slotTypeCode: item.slotTypeCode,
        sizeLabel: item.sizeLabels?.[i] ?? null,
        isOverSize: false,
        isDemo: false,
        baseAmount: rate.basePrice,
        surchargeAmount: 0,
        lineTotal: rate.basePrice,
      });
    }
    for (let i = 0; i < overCount; i++) {
      lines.push({
        slotTypeCode: item.slotTypeCode,
        sizeLabel: item.sizeLabels?.[baseCount + i] ?? null,
        isOverSize: true,
        isDemo: false,
        baseAmount: rate.basePrice,
        surchargeAmount: rate.overSizeSurcharge,
        lineTotal: rate.basePrice + rate.overSizeSurcharge,
      });
    }
  }

  const total = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  return { lines, total };
}
