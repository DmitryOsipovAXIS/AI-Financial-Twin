/**
 * OpenAPI 3.0 document for AI Financial Twin REST API.
 * Kept as a plain object so it stays readable and version-controlled without extra tooling.
 */
export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'AI Financial Twin API',
    version: '1.0.0',
    description:
      'REST API for transactions stored in PostgreSQL (`transactions_local`). JSON bodies use ISO 8601 for `timestamp`.',
  },
  servers: [{ url: '/', description: 'Current host' }],
  tags: [
    { name: 'Health', description: 'Service health' },
    { name: 'Transactions', description: 'CRUD and listing' },
    { name: 'Reports', description: 'Aggregates' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        operationId: 'getHealth',
        responses: {
          '200': {
            description: 'OK',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HealthResponse' },
              },
            },
          },
        },
      },
    },
    '/api/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'List transactions',
        operationId: 'listTransactions',
        parameters: [
          { name: 'month', in: 'query', schema: { type: 'string', example: '2026-03' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'account', in: 'query', schema: { type: 'string' } },
          { name: 'direction', in: 'query', schema: { type: 'string' } },
          { name: 'minAmount', in: 'query', schema: { type: 'number' } },
          { name: 'maxAmount', in: 'query', schema: { type: 'number' } },
        ],
        responses: {
          '200': {
            description: 'Array of transactions',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Transaction' },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Transactions'],
        summary: 'Create transaction',
        operationId: 'createTransaction',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/TransactionCreate' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Created',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Transaction' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/transactions/{id}': {
      get: {
        tags: ['Transactions'],
        summary: 'Get transaction by id',
        operationId: 'getTransactionById',
        parameters: [{ $ref: '#/components/parameters/TransactionId' }],
        responses: {
          '200': {
            description: 'Transaction',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Transaction' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      put: {
        tags: ['Transactions'],
        summary: 'Update transaction (partial)',
        operationId: 'updateTransaction',
        parameters: [{ $ref: '#/components/parameters/TransactionId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/TransactionUpdate' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Updated transaction',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Transaction' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Transactions'],
        summary: 'Delete transaction',
        operationId: 'deleteTransaction',
        parameters: [{ $ref: '#/components/parameters/TransactionId' }],
        responses: {
          '204': { description: 'No content' },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/transactions-summary/monthly': {
      get: {
        tags: ['Reports'],
        summary: 'Monthly totals by month',
        operationId: 'getMonthlySummary',
        responses: {
          '200': {
            description: 'Per-month aggregates',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/MonthlySummary' },
                },
              },
            },
          },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
  },
  components: {
    parameters: {
      TransactionId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: 'Primary key `transaction_id`',
      },
    },
    schemas: {
      HealthResponse: {
        type: 'object',
        required: ['status', 'service', 'timestamp'],
        properties: {
          status: { type: 'string', example: 'ok' },
          service: { type: 'string', example: 'ai-financial-twin-api' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      NullableString: {
        oneOf: [{ type: 'string' }, { type: 'null' }],
      },
      Transaction: {
        type: 'object',
        required: [
          'transaction_id',
          'timestamp',
          'date',
          'month',
          'account',
          'amount_rub',
          'currency',
          'direction',
        ],
        properties: {
          transaction_id: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
          date: { type: 'string', format: 'date' },
          month: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
          account: { type: 'string' },
          merchant: { $ref: '#/components/schemas/NullableString' },
          counterparty: { $ref: '#/components/schemas/NullableString' },
          category: { $ref: '#/components/schemas/NullableString' },
          subcategory: { $ref: '#/components/schemas/NullableString' },
          amount_rub: { type: 'number' },
          currency: { type: 'string' },
          direction: { type: 'string' },
          channel: { $ref: '#/components/schemas/NullableString' },
          city: { $ref: '#/components/schemas/NullableString' },
          is_recurring: { $ref: '#/components/schemas/NullableString' },
          is_transfer: { $ref: '#/components/schemas/NullableString' },
          notes: { $ref: '#/components/schemas/NullableString' },
          balance_after_rub: {
            oneOf: [{ type: 'number' }, { type: 'null' }],
          },
        },
      },
      TransactionCreate: {
        type: 'object',
        additionalProperties: false,
        required: [
          'transaction_id',
          'timestamp',
          'date',
          'month',
          'account',
          'amount_rub',
          'currency',
          'direction',
        ],
        properties: {
          transaction_id: { type: 'string', minLength: 1 },
          timestamp: { type: 'string', format: 'date-time' },
          date: { type: 'string', format: 'date' },
          month: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
          account: { type: 'string' },
          merchant: { $ref: '#/components/schemas/NullableString' },
          counterparty: { $ref: '#/components/schemas/NullableString' },
          category: { $ref: '#/components/schemas/NullableString' },
          subcategory: { $ref: '#/components/schemas/NullableString' },
          amount_rub: { type: 'number' },
          currency: { type: 'string' },
          direction: { type: 'string' },
          channel: { $ref: '#/components/schemas/NullableString' },
          city: { $ref: '#/components/schemas/NullableString' },
          is_recurring: { $ref: '#/components/schemas/NullableString' },
          is_transfer: { $ref: '#/components/schemas/NullableString' },
          notes: { $ref: '#/components/schemas/NullableString' },
          balance_after_rub: {
            oneOf: [{ type: 'number' }, { type: 'null' }],
          },
        },
      },
      TransactionUpdate: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          timestamp: { type: 'string', format: 'date-time' },
          date: { type: 'string', format: 'date' },
          month: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
          account: { type: 'string' },
          merchant: { $ref: '#/components/schemas/NullableString' },
          counterparty: { $ref: '#/components/schemas/NullableString' },
          category: { $ref: '#/components/schemas/NullableString' },
          subcategory: { $ref: '#/components/schemas/NullableString' },
          amount_rub: { type: 'number' },
          currency: { type: 'string' },
          direction: { type: 'string' },
          channel: { $ref: '#/components/schemas/NullableString' },
          city: { $ref: '#/components/schemas/NullableString' },
          is_recurring: { $ref: '#/components/schemas/NullableString' },
          is_transfer: { $ref: '#/components/schemas/NullableString' },
          notes: { $ref: '#/components/schemas/NullableString' },
          balance_after_rub: {
            oneOf: [{ type: 'number' }, { type: 'null' }],
          },
        },
      },
      MonthlySummary: {
        type: 'object',
        required: ['month', 'total_amount_rub', 'transaction_count'],
        properties: {
          month: { type: 'string', example: '2026-03' },
          total_amount_rub: { type: 'number' },
          transaction_count: { type: 'integer', format: 'int64' },
        },
      },
      ErrorBody: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string' },
        },
      },
      ValidationErrorBody: {
        type: 'object',
        required: ['error', 'details'],
        properties: {
          error: { type: 'string', example: 'Validation failed' },
          details: { type: 'object', additionalProperties: true },
        },
      },
    },
    responses: {
      BadRequest: {
        description: 'Bad request (validation or query)',
        content: {
          'application/json': {
            schema: {
              oneOf: [
                { $ref: '#/components/schemas/ErrorBody' },
                { $ref: '#/components/schemas/ValidationErrorBody' },
              ],
            },
          },
        },
      },
      NotFound: {
        description: 'Resource not found',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
          },
        },
      },
      Conflict: {
        description: 'Conflict (e.g. duplicate transaction_id)',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
          },
        },
      },
      InternalError: {
        description: 'Internal server error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorBody' },
          },
        },
      },
    },
  },
} as const;
