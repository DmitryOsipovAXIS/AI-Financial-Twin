import type { QueryResultRow } from 'pg';
import { pool } from '../config/db';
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

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  return Number(value);
}

function mapRow(row: QueryResultRow): Transaction {
  const dateVal = row['date'];
  const dateStr =
    typeof dateVal === 'string'
      ? dateVal
      : dateVal instanceof Date
        ? dateVal.toISOString().slice(0, 10)
        : String(dateVal);

  const ts = row['timestamp'];
  const timestamp =
    ts instanceof Date ? ts : new Date(ts as string | number);

  return {
    transaction_id: String(row['transaction_id']),
    timestamp,
    date: dateStr,
    month: String(row['month']),
    account: String(row['account']),
    merchant: row['merchant'] != null ? String(row['merchant']) : null,
    counterparty: row['counterparty'] != null ? String(row['counterparty']) : null,
    category: row['category'] != null ? String(row['category']) : null,
    subcategory: row['subcategory'] != null ? String(row['subcategory']) : null,
    amount_rub: toNumber(row['amount_rub']),
    currency: String(row['currency']),
    direction: String(row['direction']),
    channel: row['channel'] != null ? String(row['channel']) : null,
    city: row['city'] != null ? String(row['city']) : null,
    is_recurring: row['is_recurring'] != null ? String(row['is_recurring']) : null,
    is_transfer: row['is_transfer'] != null ? String(row['is_transfer']) : null,
    notes: row['notes'] != null ? String(row['notes']) : null,
    balance_after_rub:
      row['balance_after_rub'] != null ? toNumber(row['balance_after_rub']) : null,
  };
}

export async function findAll(filters: TransactionFilters): Promise<Transaction[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (filters.month !== undefined) {
    conditions.push(`month = $${i++}`);
    values.push(filters.month);
  }
  if (filters.category !== undefined) {
    conditions.push(`category = $${i++}`);
    values.push(filters.category);
  }
  if (filters.account !== undefined) {
    conditions.push(`account = $${i++}`);
    values.push(filters.account);
  }
  if (filters.direction !== undefined) {
    conditions.push(`direction = $${i++}`);
    values.push(filters.direction);
  }
  if (filters.minAmount !== undefined) {
    conditions.push(`amount_rub >= $${i++}`);
    values.push(filters.minAmount);
  }
  if (filters.maxAmount !== undefined) {
    conditions.push(`amount_rub <= $${i++}`);
    values.push(filters.maxAmount);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT *
    FROM transactions_local
    ${whereSql}
    ORDER BY timestamp DESC
  `;

  const result = await pool.query<QueryResultRow>(sql, values);
  return result.rows.map(mapRow);
}

export async function findById(transactionId: string): Promise<Transaction | null> {
  const result = await pool.query<QueryResultRow>(
    `SELECT * FROM transactions_local WHERE transaction_id = $1`,
    [transactionId]
  );
  const row = result.rows[0];
  return row ? mapRow(row) : null;
}

export async function create(data: TransactionCreateInput): Promise<Transaction> {
  const sql = `
    INSERT INTO transactions_local (
      transaction_id,
      timestamp,
      date,
      month,
      account,
      merchant,
      counterparty,
      category,
      subcategory,
      amount_rub,
      currency,
      direction,
      channel,
      city,
      is_recurring,
      is_transfer,
      notes,
      balance_after_rub
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
    )
    RETURNING *
  `;

  const values = [
    data.transaction_id,
    data.timestamp,
    data.date,
    data.month,
    data.account,
    data.merchant ?? null,
    data.counterparty ?? null,
    data.category ?? null,
    data.subcategory ?? null,
    data.amount_rub,
    data.currency,
    data.direction,
    data.channel ?? null,
    data.city ?? null,
    data.is_recurring ?? null,
    data.is_transfer ?? null,
    data.notes ?? null,
    data.balance_after_rub ?? null,
  ];

  const result = await pool.query<QueryResultRow>(sql, values);
  const row = result.rows[0];
  if (!row) {
    throw new Error('Insert returned no row');
  }
  return mapRow(row);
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
  const entries = Object.entries(data).filter(
    ([k, v]) =>
      updatableKeys.includes(k as keyof TransactionUpdateInput) && v !== undefined
  );

  if (entries.length === 0) {
    return findById(transactionId);
  }

  const sets: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  for (const [key, value] of entries) {
    sets.push(`${key} = $${i++}`);
    values.push(value);
  }

  values.push(transactionId);

  const sql = `
    UPDATE transactions_local
    SET ${sets.join(', ')}
    WHERE transaction_id = $${i}
    RETURNING *
  `;

  const result = await pool.query<QueryResultRow>(sql, values);
  const row = result.rows[0];
  return row ? mapRow(row) : null;
}

export async function remove(transactionId: string): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM transactions_local WHERE transaction_id = $1 RETURNING *`,
    [transactionId]
  );
  return result.rowCount === 1;
}

export async function findMonthlySummary(): Promise<MonthlySummaryRow[]> {
  const result = await pool.query<QueryResultRow>(
    `
      SELECT
        month::text AS month,
        COALESCE(SUM(amount_rub), 0)::numeric AS total_amount_rub,
        COUNT(*)::bigint AS transaction_count
      FROM transactions_local
      GROUP BY month
      ORDER BY month ASC
    `
  );

  return result.rows.map((row: QueryResultRow) => ({
    month: String(row['month']),
    total_amount_rub: toNumber(row['total_amount_rub']),
    transaction_count: Number(row['transaction_count']),
  }));
}
