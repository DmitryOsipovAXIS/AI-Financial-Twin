import type { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openapiSpec } from './openapi';

/**
 * Serves Swagger UI at `/api-docs` and the raw OpenAPI document at `/openapi.json`.
 */
export function mountSwaggerUi(app: Express): void {
  app.get('/openapi.json', (_req, res) => {
    res.json(openapiSpec);
  });

  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(openapiSpec, {
      customSiteTitle: 'AI Financial Twin API',
    })
  );
}
