import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import * as transactionService from '../services/transaction.service';

function normalizeQuery(query: Request['query']): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (typeof query !== 'object' || query === null) {
    return out;
  }
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      out[key] = value[0];
    } else {
      out[key] = value;
    }
  }
  return out;
}

function parseIdParam(raw: string | string[] | undefined): string {
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (id === undefined || id.trim() === '') {
    throw new ApiError(400, 'transaction id is required');
  }
  return id;
}

export async function getHealth(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.status(200).json({
      status: 'ok',
      service: 'ai-financial-twin-api',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getTransactions(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters = transactionService.parseListFilters(normalizeQuery(req.query));
    const rows = await transactionService.getAllTransactions(filters);
    res.status(200).json(rows);
  } catch (err) {
    next(err);
  }
}

export async function getTransactionById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseIdParam(req.params['id']);
    const row = await transactionService.getTransactionById(id);
    res.status(200).json(row);
  } catch (err) {
    next(err);
  }
}

export async function createTransaction(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const row = await transactionService.createTransaction(req.body);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseIdParam(req.params['id']);
    const row = await transactionService.updateTransaction(id, req.body);
    res.status(200).json(row);
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseIdParam(req.params['id']);
    await transactionService.deleteTransaction(id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function getMonthlySummary(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rows = await transactionService.getMonthlySummary();
    res.status(200).json(rows);
  } catch (err) {
    next(err);
  }
}
