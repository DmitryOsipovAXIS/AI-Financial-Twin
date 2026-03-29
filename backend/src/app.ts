import express from 'express';
import cors from 'cors';
import { mountSwaggerUi } from './docs/swagger';
import { transactionRouter } from './routes/transaction.routes';
import { notFoundMiddleware } from './middlewares/notFound.middleware';
import { errorMiddleware } from './middlewares/error.middleware';

export function createApp(): express.Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  mountSwaggerUi(app);

  app.use('/api', transactionRouter);

  app.get('/test-root', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
