export type TransactionType = "sale" | "payment";
export type ExpenseType = "printing" | "other";

export interface Transaction {
  id: string;
  customerId: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  customerId: string;
  type: ExpenseType;
  amount: number;
  description: string;
  date: string;
  createdAt: string;
}

export interface TransactionInput {
  amount: number;
  description: string;
  date: string;
}

export interface ExpenseInput {
  customerId: string;
  type: ExpenseType;
  amount: number;
  description: string;
  date: string;
}
