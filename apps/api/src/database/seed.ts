import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
enum Role { SELLER = 'SELLER', FRANCHISEE = 'FRANCHISEE', ADMIN = 'ADMIN' }

async function main() {
  console.log('Seeding database...');
  const hash = (p: string) => bcrypt.hash(p, 12);

  await prisma.scan.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.product.deleteMany();
  await prisma.slot.deleteMany();
  await prisma.point.deleteMany();
  await prisma.tariff.deleteMany();
  await prisma.seller.deleteMany();
  await prisma.franchisee.deleteMany();
  await prisma.user.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.loginAttempt.deleteMany();

  await prisma.user.create({ data: { email: 'admin@showroom33.ru', passwordHash: await hash('Admin123!'), role: Role.ADMIN } });

  const sellerUser = await prisma.user.create({ data: { email: 'seller@test.com', passwordHash: await hash('Seller123!'), role: Role.SELLER } });
  await prisma.seller.create({ data: { userId: sellerUser.id, brandName: 'Test Brand', inn: '7701234567', balance: 10000 } });

  const frUser = await prisma.user.create({ data: { email: 'franchisee@test.com', passwordHash: await hash('Franchise123!'), role: Role.FRANCHISEE } });
  const franchisee = await prisma.franchisee.create({ data: { userId: frUser.id, city: 'Moscow', companyName: 'Showroom 33 LLC' } });
  const point = await prisma.point.create({ data: { franchiseeId: franchisee.id, address: 'Moscow, Tverskaya 15', tcName: 'TC Gallery', isActive: true } });

  await Promise.all([
    prisma.slot.create({ data: { pointId: point.id, number: 'A-01', zone: 'STANDARD' } }),
    prisma.slot.create({ data: { pointId: point.id, number: 'A-02', zone: 'STANDARD' } }),
    prisma.slot.create({ data: { pointId: point.id, number: 'B-01', zone: 'PREMIUM' } }),
    prisma.slot.create({ data: { pointId: point.id, number: 'E-01', zone: 'ENTRANCE' } }),
  ]);

  await Promise.all([
    prisma.tariff.create({ data: { name: 'Start', durationDays: 7, price: 2000, slotsCount: 1 } }),
    prisma.tariff.create({ data: { name: 'Business', durationDays: 30, price: 8000, slotsCount: 2 } }),
    prisma.tariff.create({ data: { name: 'Premium', durationDays: 90, price: 20000, slotsCount: 3 } }),
  ]);

  console.log('Done! Users: admin@showroom33.ru/Admin123!, seller@test.com/Seller123!, franchisee@test.com/Franchise123!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
