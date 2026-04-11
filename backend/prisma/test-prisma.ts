import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'error'],
});

async function debug() {
  try {
    const result = await prisma.$queryRawUnsafe(`
      SELECT current_schema();
    `);

    console.log('Current schema:', result);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debug();