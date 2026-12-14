import {
  computeQuote,
  BillingCalculationError,
  RateSnapshot,
  QuoteRequest,
} from './billing.calculator';

const rates: RateSnapshot[] = [
  { slotTypeCode: 'HANGER', durationWeeks: 2, basePrice: 2000, overSizeSurcharge: 500, demoPrice: 1000, demoAllowed: true },
  { slotTypeCode: 'HANGER', durationWeeks: 4, basePrice: 3600, overSizeSurcharge: 500, demoPrice: null, demoAllowed: true },
  { slotTypeCode: 'SHOE_SHELF', durationWeeks: 2, basePrice: 2500, overSizeSurcharge: 600, demoPrice: 1200, demoAllowed: true },
  { slotTypeCode: 'SHOE_SHELF', durationWeeks: 4, basePrice: 4500, overSizeSurcharge: 600, demoPrice: null, demoAllowed: true },
  { slotTypeCode: 'SHOWCASE', durationWeeks: 2, basePrice: 3000, overSizeSurcharge: 0, demoPrice: null, demoAllowed: false },
  { slotTypeCode: 'SHOWCASE', durationWeeks: 4, basePrice: 5400, overSizeSurcharge: 0, demoPrice: null, demoAllowed: false },
];

const config = { baseSizeN: 5 };

describe('computeQuote', () => {
  it('1. одежда 5 размеров (=N), 2 недели: все по базовой ставке', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'CLOTHING', placementMode: 'FULL_GRID', slotTypeCode: 'HANGER', sizesCount: 5 }],
    };
    const q = computeQuote(req, rates, config);
    expect(q.lines).toHaveLength(5);
    expect(q.lines.every((l) => l.lineTotal === 2000 && !l.isOverSize)).toBe(true);
    expect(q.total).toBe(10000);
  });

  it('2. одежда 8 размеров (>N), 2 недели: 5 базовых + 3 с надбавкой', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'CLOTHING', placementMode: 'FULL_GRID', slotTypeCode: 'HANGER', sizesCount: 8 }],
    };
    const q = computeQuote(req, rates, config);
    expect(q.lines.filter((l) => !l.isOverSize)).toHaveLength(5);
    expect(q.lines.filter((l) => l.isOverSize)).toHaveLength(3);
    expect(q.total).toBe(5 * 2000 + 3 * 2500);
  });

  it('3. обувь 6 размеров, 4 недели: 5 базовых + 1 с надбавкой', () => {
    const req: QuoteRequest = {
      durationWeeks: 4,
      items: [{ category: 'SHOES', placementMode: 'FULL_GRID', slotTypeCode: 'SHOE_SHELF', sizesCount: 6 }],
    };
    const q = computeQuote(req, rates, config);
    expect(q.total).toBe(5 * 4500 + 1 * (4500 + 600));
  });

  it('4. парфюм 7 размеров, надбавка 0: сверхразмеры по базовой ставке', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'PERFUME', placementMode: 'FULL_GRID', slotTypeCode: 'SHOWCASE', sizesCount: 7 }],
    };
    const q = computeQuote(req, rates, config);
    expect(q.total).toBe(7 * 3000);
  });

  it('5. демо одежда, 2 недели: одна строка по demoPrice', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'CLOTHING', placementMode: 'DEMO', slotTypeCode: 'HANGER', sizesCount: 1 }],
    };
    const q = computeQuote(req, rates, config);
    expect(q.lines).toHaveLength(1);
    expect(q.lines[0].isDemo).toBe(true);
    expect(q.total).toBe(1000);
  });

  it('6. демо обувь, 2 недели: demoPrice обуви', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'SHOES', placementMode: 'DEMO', slotTypeCode: 'SHOE_SHELF', sizesCount: 1 }],
    };
    expect(computeQuote(req, rates, config).total).toBe(1200);
  });

  it('7. демо парфюм: запрещено', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'PERFUME', placementMode: 'DEMO', slotTypeCode: 'SHOWCASE', sizesCount: 1 }],
    };
    expect(() => computeQuote(req, rates, config)).toThrow(BillingCalculationError);
  });

  it('8. демо на 4 недели: запрещено', () => {
    const req: QuoteRequest = {
      durationWeeks: 4,
      items: [{ category: 'CLOTHING', placementMode: 'DEMO', slotTypeCode: 'HANGER', sizesCount: 1 }],
    };
    expect(() => computeQuote(req, rates, config)).toThrow(BillingCalculationError);
  });

  it('9. демо на витрине (demoPrice null): запрещено', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'CLOTHING', placementMode: 'DEMO', slotTypeCode: 'SHOWCASE', sizesCount: 1 }],
    };
    expect(() => computeQuote(req, rates, config)).toThrow(BillingCalculationError);
  });

  it('10. ноль размеров: ошибка валидации', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'CLOTHING', placementMode: 'FULL_GRID', slotTypeCode: 'HANGER', sizesCount: 0 }],
    };
    expect(() => computeQuote(req, rates, config)).toThrow(BillingCalculationError);
  });

  it('11. смешанная бронь: полная сетка одежды + демо обуви', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [
        { category: 'CLOTHING', placementMode: 'FULL_GRID', slotTypeCode: 'HANGER', sizesCount: 8 },
        { category: 'SHOES', placementMode: 'DEMO', slotTypeCode: 'SHOE_SHELF', sizesCount: 1 },
      ],
    };
    const q = computeQuote(req, rates, config);
    expect(q.total).toBe(5 * 2000 + 3 * 2500 + 1200);
  });

  it('12. N=0: все размеры считаются сверх базового ряда', () => {
    const req: QuoteRequest = {
      durationWeeks: 2,
      items: [{ category: 'CLOTHING', placementMode: 'FULL_GRID', slotTypeCode: 'HANGER', sizesCount: 3 }],
    };
    const q = computeQuote(req, rates, { baseSizeN: 0 });
    expect(q.lines.every((l) => l.isOverSize)).toBe(true);
    expect(q.total).toBe(3 * 2500);
  });
});
