import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller';

export const transactionRouter = Router();

transactionRouter.get('/health', transactionController.getHealth);
transactionRouter.get(
  '/transactions-summary/monthly',
  transactionController.getMonthlySummary
);
transactionRouter.get('/transactions', transactionController.getTransactions);
transactionRouter.get('/transactions/:id', transactionController.getTransactionById);
transactionRouter.post('/transactions', transactionController.createTransaction);
transactionRouter.put('/transactions/:id', transactionController.updateTransaction);
transactionRouter.delete('/transactions/:id', transactionController.deleteTransaction);
