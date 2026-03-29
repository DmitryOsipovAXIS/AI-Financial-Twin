import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from '../utils/ApiError';
import type { TransactionCreateInput, TransactionUpdateInput } from '../models/transaction.model';
import * as transactionRepository from '../repositories/transaction.repository';
import type { TransactionFilters } from '../repositories/transaction.repository';

function isUniqueViolation(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'
  );
}

const nullableString = z.union([z.string(), z.null()]).optional();

const transactionCreateSchema = z
  .object({
    transaction_id: z.string().min(1, 'transaction_id cannot be empty'),
    timestamp: z.coerce.date(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
    month: z.string().regex(/^\d{4}-\d{2}$/, 'month must be YYYY-MM'),
    account: z.string().min(1, 'account is required'),
    merchant: nullableString,
    counterparty: nullableString,
    category: nullableString,
    subcategory: nullableString,
    amount_rub: z.number().finite(),
    currency: z.string().min(1, 'currency is required'),
    direction: z.string().min(1, 'direction is required'),
    channel: nullableString,
    city: nullableString,
    is_recurring: nullableString,
    is_transfer: nullableString,
    notes: nullableString,
    balance_after_rub: z.union([z.number().finite(), z.null()]).optional(),
  })
  .strict();

const transactionUpdateSchema = z
  .object({
    timestamp: z.coerce.date().optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    account: z.string().min(1).optional(),
    merchant: nullableString,
    counterparty: nullableString,
    category: nullableString,
    subcategory: nullableString,
    amount_rub: z.number().finite().optional(),
    currency: z.string().min(1).optional(),
    direction: z.string().min(1).optional(),
    channel: nullableString,
    city: nullableString,
    is_recurring: nullableString,
    is_transfer: nullableString,
    notes: nullableString,
    balance_after_rub: z.union([z.number().finite(), z.null()]).optional(),
  })
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field is required for update',
  });

const listFiltersSchema = z
  .object({
    month: z.string().optional(),
    category: z.string().optional(),
    account: z.string().optional(),
    direction: z.string().optional(),
    minAmount: z.coerce.number().finite().optional(),
    maxAmount: z.coerce.number().finite().optional(),
  })
  .strict();

function formatZodError(err: z.ZodError): string {
  return err.issues.map((e) => `${e.path.join('.') || 'query'}: ${e.message}`).join('; ');
}

export function parseListFilters(input: Record<string, unknown>): TransactionFilters {
  const parsed = listFiltersSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError(400, formatZodError(parsed.error));
  }
  const { minAmount, maxAmount, ...rest } = parsed.data;
  if (
    minAmount !== undefined &&
    maxAmount !== undefined &&
    minAmount > maxAmount
  ) {
    throw new ApiError(400, 'minAmount cannot be greater than maxAmount');
  }
  const filters: TransactionFilters = { ...rest };
  if (minAmount !== undefined) filters.minAmount = minAmount;
  if (maxAmount !== undefined) filters.maxAmount = maxAmount;
  return filters;
}

export async function getAllTransactions(filters: TransactionFilters) {
  return transactionRepository.findAll(filters);
}

export async function getTransactionById(id: string) {
  const row = await transactionRepository.findById(id);
  if (!row) {
    throw new ApiError(404, 'Transaction not found');
  }
  return row;
}

export async function createTransaction(body: unknown) {
  const parsed = transactionCreateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, formatZodError(parsed.error));
  }
  const data = parsed.data as TransactionCreateInput;
  try {
    return await transactionRepository.create(data);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(409, 'Transaction with this transaction_id already exists');
    }
    throw err;
  }
}

export async function updateTransaction(id: string, body: unknown) {
  const parsed = transactionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, formatZodError(parsed.error));
  }
  const data = parsed.data as TransactionUpdateInput;
  const existing = await transactionRepository.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Transaction not found');
  }
  const updated = await transactionRepository.update(id, data);
  if (!updated) {
    throw new ApiError(404, 'Transaction not found');
  }
  return updated;
}

export async function deleteTransaction(id: string): Promise<void> {
  const existing = await transactionRepository.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Transaction not found');
  }
  const deleted = await transactionRepository.remove(id);
  if (!deleted) {
    throw new ApiError(404, 'Transaction not found');
  }
}

export async function getMonthlySummary() {
  return transactionRepository.findMonthlySummary();
}
