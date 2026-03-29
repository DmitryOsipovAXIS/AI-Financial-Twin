import { Prisma } from '@prisma/client';
import type { Transaction as PrismaTransaction } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type {
  Transaction,
  TransactionCreateInput,
  TransactionUpdateInput,
} from '../models/transaction.model';

export type TransactionFilters = {
  month?: string;
  category?: string;
  account?: string;
  direction?: string;
  minAmount?: number;
  maxAmount?: number;
};

export type MonthlySummaryRow = {
  month: string;
  total_amount_rub: number;
  transaction_count: number;
};

function logRepoError(operation: string, err: unknown): void {
  console.error(`[transaction.repository] ${operation}`, err);
}

function toNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  return Number(value);
}

function parseDateOnly(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateOnly(value: Date): string {
  const y = value.getUTCFullYear();
  const m = String(value.getUTCMonth() + 1).padStart(2, '0');
  const d = String(value.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function mapRecord(row: PrismaTransaction): Transaction {
  return {
    transaction_id: row.transaction_id,
    timestamp: row.timestamp,
    date: formatDateOnly(row.date),
    month: row.month,
    account: row.account,
    merchant: row.merchant,
    counterparty: row.counterparty,
    category: row.category,
    subcategory: row.subcategory,
    amount_rub: toNumber(row.amount_rub),
    currency: row.currency,
    direction: row.direction,
    channel: row.channel,
    city: row.city,
    is_recurring: row.is_recurring,
    is_transfer: row.is_transfer,
    notes: row.notes,
    balance_after_rub:
      row.balance_after_rub !== null ? toNumber(row.balance_after_rub) : null,
  };
}

function buildWhere(filters: TransactionFilters): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = {};
  if (filters.month !== undefined) where.month = filters.month;
  if (filters.category !== undefined) where.category = filters.category;
  if (filters.account !== undefined) where.account = filters.account;
  if (filters.direction !== undefined) where.direction = filters.direction;

  if (filters.minAmount !== undefined || filters.maxAmount !== undefined) {
    where.amount_rub = {};
    if (filters.minAmount !== undefined) {
      where.amount_rub.gte = filters.minAmount;
    }
    if (filters.maxAmount !== undefined) {
      where.amount_rub.lte = filters.maxAmount;
    }
  }

  return where;
}

export async function findAll(filters: TransactionFilters): Promise<Transaction[]> {
  try {
    const rows = await prisma.transaction.findMany({
      where: buildWhere(filters),
      orderBy: { timestamp: 'desc' },
    });
    return rows.map(mapRecord);
  } catch (err) {
    logRepoError('findAll', err);
    throw err;
  }
}

export async function findById(transactionId: string): Promise<Transaction | null> {
  try {
    const row = await prisma.transaction.findUnique({
      where: { transaction_id: transactionId },
    });
    return row ? mapRecord(row) : null;
  } catch (err) {
    logRepoError('findById', err);
    throw err;
  }
}

export async function create(data: TransactionCreateInput): Promise<Transaction> {
  try {
    const row = await prisma.transaction.create({
      data: {
        transaction_id: data.transaction_id,
        timestamp: data.timestamp,
        date: parseDateOnly(data.date),
        month: data.month,
        account: data.account,
        merchant: data.merchant ?? null,
        counterparty: data.counterparty ?? null,
        category: data.category ?? null,
        subcategory: data.subcategory ?? null,
        amount_rub: data.amount_rub,
        currency: data.currency,
        direction: data.direction,
        channel: data.channel ?? null,
        city: data.city ?? null,
        is_recurring: data.is_recurring ?? null,
        is_transfer: data.is_transfer ?? null,
        notes: data.notes ?? null,
        balance_after_rub: data.balance_after_rub ?? null,
      },
    });
    return mapRecord(row);
  } catch (err) {
    logRepoError('create', err);
    throw err;
  }
}

const updatableKeys: readonly (keyof TransactionUpdateInput)[] = [
  'timestamp',
  'date',
  'month',
  'account',
  'merchant',
  'counterparty',
  'category',
  'subcategory',
  'amount_rub',
  'currency',
  'direction',
  'channel',
  'city',
  'is_recurring',
  'is_transfer',
  'notes',
  'balance_after_rub',
];

export async function update(
  transactionId: string,
  data: TransactionUpdateInput
): Promise<Transaction | null> {
  try {
    const entries = Object.entries(data).filter(
      ([k, v]) =>
        updatableKeys.includes(k as keyof TransactionUpdateInput) && v !== undefined
    );

    if (entries.length === 0) {
      return findById(transactionId);
    }

    const prismaData: Prisma.TransactionUpdateInput = {};
    for (const [key, value] of entries) {
      if (key === 'date' && typeof value === 'string') {
        prismaData.date = parseDateOnly(value);
        continue;
      }
      switch (key) {
        case 'timestamp':
          prismaData.timestamp = value as Date;
          break;
        case 'month':
          prismaData.month = value as string;
          break;
        case 'account':
          prismaData.account = value as string;
          break;
        case 'merchant':
          prismaData.merchant = value as string | null | undefined;
          break;
        case 'counterparty':
          prismaData.counterparty = value as string | null | undefined;
          break;
        case 'category':
          prismaData.category = value as string | null | undefined;
          break;
        case 'subcategory':
          prismaData.subcategory = value as string | null | undefined;
          break;
        case 'amount_rub':
          prismaData.amount_rub = value as number;
          break;
        case 'currency':
          prismaData.currency = value as string;
          break;
        case 'direction':
          prismaData.direction = value as string;
          break;
        case 'channel':
          prismaData.channel = value as string | null | undefined;
          break;
        case 'city':
          prismaData.city = value as string | null | undefined;
          break;
        case 'is_recurring':
          prismaData.is_recurring = value as string | null | undefined;
          break;
        case 'is_transfer':
          prismaData.is_transfer = value as string | null | undefined;
          break;
        case 'notes':
          prismaData.notes = value as string | null | undefined;
          break;
        case 'balance_after_rub':
          prismaData.balance_after_rub = value as number | null | undefined;
          break;
        default:
          break;
      }
    }

    const row = await prisma.transaction.update({
      where: { transaction_id: transactionId },
      data: prismaData,
    });
    return mapRecord(row);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return null;
    }
    logRepoError('update', err);
    throw err;
  }
}

export async function remove(transactionId: string): Promise<boolean> {
  try {
    const result = await prisma.transaction.deleteMany({
      where: { transaction_id: transactionId },
    });
    return result.count === 1;
  } catch (err) {
    logRepoError('remove', err);
    throw err;
  }
}

export async function findMonthlySummary(): Promise<MonthlySummaryRow[]> {
  try {
    const rows = await prisma.transaction.groupBy({
      by: ['month'],
      _sum: { amount_rub: true },
      _count: { _all: true },
      orderBy: { month: 'asc' },
    });

    return rows.map((r) => ({
      month: r.month,
      total_amount_rub: toNumber(r._sum.amount_rub),
      transaction_count: r._count._all,
    }));
  } catch (err) {
    logRepoError('findMonthlySummary', err);
    throw err;
  }
}
