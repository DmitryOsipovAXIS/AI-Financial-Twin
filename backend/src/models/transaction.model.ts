export interface Transaction {
  transaction_id: string;
  timestamp: Date;
  date: string;
  month: string;
  account: string;
  merchant: string | null;
  counterparty: string | null;
  category: string | null;
  subcategory: string | null;
  amount_rub: number;
  currency: string;
  direction: string;
  channel: string | null;
  city: string | null;
  is_recurring: string | null;
  is_transfer: string | null;
  notes: string | null;
  balance_after_rub: number | null;
}

export type TransactionCreateInput = Pick<
  Transaction,
  | 'transaction_id'
  | 'timestamp'
  | 'date'
  | 'month'
  | 'account'
  | 'amount_rub'
  | 'currency'
  | 'direction'
> &
  Partial<
    Pick<
      Transaction,
      | 'merchant'
      | 'counterparty'
      | 'category'
      | 'subcategory'
      | 'channel'
      | 'city'
      | 'is_recurring'
      | 'is_transfer'
      | 'notes'
      | 'balance_after_rub'
    >
  >;

export type TransactionUpdateInput = Partial<
  Omit<TransactionCreateInput, 'transaction_id'>
>;
