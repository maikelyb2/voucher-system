import { addDoc, collection, getDocs, orderBy, query, where, writeBatch, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Transaction, TransactionInput, Expense, ExpenseInput } from "@/types/transaction";
import { getCustomer } from "./customer-service";

const transactionCollection = () => (db ? collection(db, "transactions") : null);
const expenseCollection = () => (db ? collection(db, "expenses") : null);

export async function addSale(customerId: string, input: TransactionInput): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const customer = await getCustomer(customerId);
  if (!customer) throw new Error("Customer not found.");

  const batch = writeBatch(db);
  const transactionRef = doc(transactionCollection()!);
  batch.set(transactionRef, {
    customerId,
    type: "sale",
    amount: Number(input.amount),
    description: input.description.trim(),
    date: input.date,
    createdAt: new Date().toISOString(),
  });
  batch.update(doc(db, "customers", customerId), {
    balance: Number(customer.balance) + Number(input.amount),
  });
  await batch.commit();
}

export async function addPayment(customerId: string, input: TransactionInput): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const customer = await getCustomer(customerId);
  if (!customer) throw new Error("Customer not found.");

  if (Number(customer.balance) < Number(input.amount)) {
    throw new Error("Payment exceeds current balance.");
  }

  const batch = writeBatch(db);
  const transactionRef = doc(transactionCollection()!);
  batch.set(transactionRef, {
    customerId,
    type: "payment",
    amount: Number(input.amount),
    description: input.description.trim(),
    date: input.date,
    createdAt: new Date().toISOString(),
  });
  batch.update(doc(db, "customers", customerId), {
    balance: Number(customer.balance) - Number(input.amount),
  });
  await batch.commit();
}

export async function updateTransaction(transactionId: string, customerId: string, oldTransaction: Transaction, input: TransactionInput): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const customer = await getCustomer(customerId);
  if (!customer) throw new Error("Customer not found.");

  const amountDifference = Number(input.amount) - oldTransaction.amount;
  const newBalance = Number(customer.balance) + amountDifference;

  if (oldTransaction.type === "payment" && newBalance > Number(customer.balance) + oldTransaction.amount) {
    throw new Error("Updated payment exceeds current balance.");
  }

  const batch = writeBatch(db);
  batch.update(doc(transactionCollection()!, transactionId), {
    amount: Number(input.amount),
    description: input.description.trim(),
    date: input.date,
  });
  batch.update(doc(db, "customers", customerId), {
    balance: newBalance,
  });
  await batch.commit();
}

export async function deleteTransaction(transactionId: string, customerId: string, transaction: Transaction): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const customer = await getCustomer(customerId);
  if (!customer) throw new Error("Customer not found.");

  const amountAdjustment = transaction.type === "sale" ? -transaction.amount : transaction.amount;
  const newBalance = Number(customer.balance) + amountAdjustment;

  const batch = writeBatch(db);
  batch.delete(doc(transactionCollection()!, transactionId));
  batch.update(doc(db, "customers", customerId), {
    balance: newBalance,
  });
  await batch.commit();
}

export async function getTransactionsByCustomer(customerId: string): Promise<Transaction[]> {
  if (!db) throw new Error("Firebase is not configured.");

  const q = query(transactionCollection()!, where("customerId", "==", customerId), orderBy("date", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Transaction, "id">) }));
}

export async function addExpense(input: ExpenseInput): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const customer = await getCustomer(input.customerId);
  if (!customer) throw new Error("Customer not found.");

  await addDoc(expenseCollection()!, {
    customerId: input.customerId,
    type: input.type,
    amount: Number(input.amount),
    description: input.description.trim(),
    date: input.date,
    createdAt: new Date().toISOString(),
  });
}

export async function updateExpense(expenseId: string, input: ExpenseInput): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const customer = await getCustomer(input.customerId);
  if (!customer) throw new Error("Customer not found.");

  await updateDoc(doc(expenseCollection()!, expenseId), {
    customerId: input.customerId,
    type: input.type,
    amount: Number(input.amount),
    description: input.description.trim(),
    date: input.date,
  });
}

export async function deleteExpense(expenseId: string): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  await deleteDoc(doc(expenseCollection()!, expenseId));
}

export async function getAllExpenses(): Promise<Expense[]> {
  if (!db) throw new Error("Firebase is not configured.");

  const q = query(expenseCollection()!, orderBy("date", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Expense, "id">) }));
}

export async function getAllTransactions(): Promise<Transaction[]> {
  if (!db) throw new Error("Firebase is not configured.");

  const q = query(transactionCollection()!, orderBy("date", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Transaction, "id">) }));
}
