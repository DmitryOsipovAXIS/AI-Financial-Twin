import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.flatten(),
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    console.error('[Prisma]', err.code, err.message, err.meta);
  } else if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error('[Prisma] initialization failed:', err.message);
  } else {
    console.error(err);
  }
  res.status(500).json({ error: 'Internal server error' });
}
