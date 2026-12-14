const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const p = new PrismaClient();

async function main() {
  await p.billingConfig.upsert({
    where: { id: 'global' },
    update: {},
    create: { id: 'global', baseSizeN: 5, storagePricePerWeek: 100, initialDemoQuota: 3, demoCooldownDays: 30 },
  });

  const hanger = await p.slotType.upsert({ where: { code: 'HANGER' }, update: {}, create: { code: 'HANGER', name: 'Вешалка', demoAllowed: true } });
  const shoe = await p.slotType.upsert({ where: { code: 'SHOE_SHELF' }, update: {}, create: { code: 'SHOE_SHELF', name: 'Обувная полка', demoAllowed: true } });
  const showcase = await p.slotType.upsert({ where: { code: 'SHOWCASE' }, update: {}, create: { code: 'SHOWCASE', name: 'Витрина (парфюм)', demoAllowed: false } });

  const rates = [
    [hanger, 2000, 3600, 500, 1000],
    [shoe, 2500, 4500, 600, 1200],
    [showcase, 3000, 5400, 0, null],
  ];
  for (const [type, base2, base4, over, demo] of rates) {
    await p.slotRate.upsert({
      where: { slotTypeId_durationWeeks: { slotTypeId: type.id, durationWeeks: 2 } },
      update: {},
      create: { slotTypeId: type.id, durationWeeks: 2, basePrice: base2, overSizeSurcharge: over, demoPrice: demo },
    });
    await p.slotRate.upsert({
      where: { slotTypeId_durationWeeks: { slotTypeId: type.id, durationWeeks: 4 } },
      update: {},
      create: { slotTypeId: type.id, durationWeeks: 4, basePrice: base4, overSizeSurcharge: over, demoPrice: demo },
    });
  }

  const adminHash = bcrypt.hashSync('milliarD100', 10);
  const testHash = bcrypt.hashSync('Test1234!', 10);
  const admin = await p.user.upsert({ where: { email: 'mmiz27@icloud.com' }, update: {}, create: { email: 'mmiz27@icloud.com', passwordHash: adminHash, role: 'ADMIN' } });
  const sellerUser = await p.user.upsert({ where: { email: 'test@example.com' }, update: {}, create: { email: 'test@example.com', passwordHash: testHash, role: 'SELLER' } });
  const frUser = await p.user.upsert({ where: { email: 'franchisee@example.com' }, update: {}, create: { email: 'franchisee@example.com', passwordHash: testHash, role: 'FRANCHISEE' } });

  const seller = await p.seller.upsert({ where: { userId: sellerUser.id }, update: {}, create: { userId: sellerUser.id, brandName: 'Demo Brand' } });
  const fr = await p.franchisee.upsert({ where: { userId: frUser.id }, update: {}, create: { userId: frUser.id, city: 'Владимир', companyName: 'Demo Point LLC' } });
  const point = await p.point.upsert({ where: { franchiseeId: fr.id }, update: {}, create: { franchiseeId: fr.id, address: 'ул. Девическая, 1', tcName: 'ТЦ Демо' } });

  const slotDefs = [
    ['A-01', hanger], ['A-02', hanger], ['A-03', hanger], ['A-04', hanger],
    ['B-01', shoe], ['B-02', shoe], ['B-03', shoe], ['B-04', shoe],
    ['C-01', showcase], ['C-02', showcase], ['C-03', showcase], ['C-04', showcase],
  ];
  for (const [num, type] of slotDefs) {
    await p.slot.upsert({
      where: { pointId_number: { pointId: point.id, number: num } },
      update: {},
      create: { pointId: point.id, number: num, zone: 'STANDARD', slotTypeId: type.id },
    });
  }

  const sizes = ['XS','S','M','L','XL','XXL','36','37','38','39','40','41','42','43','44','45','50 мл','100 мл'];
  for (let i = 0; i < sizes.length; i++) {
    await p.sizeValue.upsert({ where: { label: sizes[i] }, update: {}, create: { label: sizes[i], sort: i } });
  }

  console.log('✅ Демо-данные созданы: 3 пользователя, 3 типа слотов, 6 ставок, 12 слотов, 18 размеров');
}

main().catch((e) => { console.error('❌', e.message); process.exit(1); }).finally(() => p.$disconnect());
