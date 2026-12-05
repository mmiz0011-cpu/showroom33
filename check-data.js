const { PrismaClient } = require('./node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('=== СЛОТЫ ===');
  const slots = await prisma.slot.findMany({
    include: { currentBooking: { include: { product: true, seller: { include: { user: true } } } } }
  });
  console.log(JSON.stringify(slots, null, 2));

  console.log('\n=== БРОНИРОВАНИЯ ===');
  const bookings = await prisma.booking.findMany({ orderBy: { createdAt: 'desc' } });
  console.log(JSON.stringify(bookings, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
