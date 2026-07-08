"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogFooter, DialogPanel } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { getCustomer, updateCustomer } from "@/services/customer-service";
import { addPayment, addSale, getTransactionsByCustomer, updateTransaction, deleteTransaction } from "@/services/transaction-service";
import type { Customer } from "@/types/customer";
import type { Transaction } from "@/types/transaction";
import { formatCurrency, formatDate } from "@/utils/format";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";

interface TransactionFormValues {
  amount: string;
  description: string;
  date: string;
}

export default function CustomerDetailsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const editMode = searchParams.get("edit") === "1";
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<"sale" | "payment">("sale");
  const [overPayment, setOverPayment] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [formValues, setFormValues] = useState<TransactionFormValues>({
    amount: "",
    description: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [errors, setErrors] = useState<Partial<Record<keyof TransactionFormValues, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !params.id) return;
    const load = async () => {
      const data = await getCustomer(params.id);
      const txns = await getTransactionsByCustomer(params.id);
      setCustomer(data);
      setTransactions(txns);
      setLoadingData(false);
    };
    load();
  }, [params.id, user]);

  const validate = () => {
    const nextErrors: Partial<Record<keyof TransactionFormValues, string>> = {};
    if (!formValues.amount || Number(formValues.amount) <= 0) nextErrors.amount = "Amount must be greater than zero";
    if (!formValues.description.trim()) nextErrors.description = "Description is required";
    if (!formValues.date) nextErrors.date = "Date is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!customer || !params.id) return;
    if (!validate()) return;

    const values = {
      amount: Number(formValues.amount),
      description: formValues.description.trim(),
      date: formValues.date,
    };

    if (transactionType === "payment" && values.amount > customer.balance && !editingTransaction) {
      setOverPayment(true);
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, params.id, editingTransaction, values);
        toast.success("Transaction updated.");
      } else {
        if (transactionType === "sale") {
          await addSale(params.id, values);
          toast.success("Sale recorded.");
        } else {
          await addPayment(params.id, values);
          toast.success("Payment recorded.");
        }
      }
      setOverPayment(false);
      setDialogOpen(false);
      setEditingTransaction(null);
      const updatedCustomer = await getCustomer(params.id);
      const updatedTransactions = await getTransactionsByCustomer(params.id);
      setCustomer(updatedCustomer);
      setTransactions(updatedTransactions);
      setFormValues({ amount: "", description: "", date: new Date().toISOString().slice(0, 10) });
      setErrors({});
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save transaction.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDeleteConfirm = async () => {
    if (!deleteConfirmId || !params.id) return;
    const txn = transactions.find((t) => t.id === deleteConfirmId);
    if (!txn) return;

    try {
      await deleteTransaction(deleteConfirmId, params.id, txn);
      toast.success("Transaction deleted.");
      const updatedCustomer = await getCustomer(params.id);
      const updatedTransactions = await getTransactionsByCustomer(params.id);
      setCustomer(updatedCustomer);
      setTransactions(updatedTransactions);
      setDeleteConfirmId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete transaction.");
    }
  };

  const openEditDialog = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setTransactionType(transaction.type);
    setFormValues({
      amount: transaction.amount.toString(),
      description: transaction.description,
      date: transaction.date,
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingTransaction(null);
    setFormValues({ amount: "", description: "", date: new Date().toISOString().slice(0, 10) });
    setErrors({});
  };

  const balance = customer?.balance ?? 0;
  const recentTransactions = useMemo(() => [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [transactions]);

  if (loadingData || !customer) {
    return (<AppShell title="Customer"><div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /></AppShell>);
  }

  return (
    <AuthGuard>
      <AppShell title={customer.name} actions={<Button onClick={() => setDialogOpen(true)}><Plus className="mr-2 h-4 w-4" />New Transaction</Button>}>
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-sm text-slate-500">Current balance</p>
                <p className="text-4xl font-semibold">{formatCurrency(balance)}</p>
              </div>
              <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                <div className="text-sm text-slate-500">Phone</div>
                <div className="font-medium">{customer.phone || "—"}</div>
                <div className="mt-2 text-sm text-slate-500">Notes</div>
                <div className="font-medium">{customer.notes || "No notes."}</div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Transaction History</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">Newest transactions appear first.</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3">Description</th>
                    <th className="px-3 py-3">Amount</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.length === 0 ? (
                    <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">No transactions yet.</td></tr>
                  ) : recentTransactions.map((tx) => (
                    <tr key={tx.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="px-3 py-3">{formatDate(tx.date)}</td>
                      <td className="px-3 py-3">{tx.type === "sale" ? "Sale" : "Payment"}</td>
                      <td className="px-3 py-3">{tx.description}</td>
                      <td className={`px-3 py-3 font-medium ${tx.type === "sale" ? "text-emerald-600" : "text-rose-600"}`}>{tx.type === "sale" ? "+" : "-"}{formatCurrency(tx.amount)}</td>
                      <td className="px-3 py-3 flex gap-2">
                        <button onClick={() => openEditDialog(tx)} className="text-blue-600 hover:text-blue-700 dark:text-blue-400">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => setDeleteConfirmId(tx.id)} className="text-rose-600 hover:text-rose-700 dark:text-rose-400">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
          <DialogPanel title={editingTransaction ? "Edit Transaction" : "New Transaction"}>
            <div className="mb-4 flex gap-2">
              <Button variant={transactionType === "sale" ? "primary" : "secondary"} type="button" onClick={() => setTransactionType("sale")} disabled={!!editingTransaction}>Sale</Button>
              <Button variant={transactionType === "payment" ? "primary" : "secondary"} type="button" onClick={() => setTransactionType("payment")} disabled={!!editingTransaction}>Payment</Button>
            </div>
            <form onSubmit={onSubmit} className="space-y-4">
              <Input label="Amount" type="number" step="0.01" value={formValues.amount} onChange={(event) => setFormValues((current) => ({ ...current, amount: event.target.value }))} error={errors.amount} />
              <Input label="Description" value={formValues.description} onChange={(event) => setFormValues((current) => ({ ...current, description: event.target.value }))} error={errors.description} />
              <Input label="Date" type="date" value={formValues.date} onChange={(event) => setFormValues((current) => ({ ...current, date: event.target.value }))} error={errors.date} />
              {overPayment ? <p className="text-sm text-rose-600">Payment exceeds current balance. Confirm to proceed?</p> : null}
              <DialogFooter>
                <Button variant="secondary" type="button" onClick={closeDialog}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>{editingTransaction ? "Update" : transactionType === "sale" ? "Record Sale" : "Record Payment"}</Button>
              </DialogFooter>
            </form>
          </DialogPanel>
        </Dialog>

        {deleteConfirmId && (
          <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
            <DialogPanel title="Delete Transaction">
              <p className="text-sm text-slate-600 dark:text-slate-300">Are you sure you want to delete this transaction? This will adjust the customer balance accordingly.</p>
              <DialogFooter>
                <Button variant="secondary" type="button" onClick={() => setDeleteConfirmId(null)}>Cancel</Button>
                <Button variant="primary" type="button" onClick={onDeleteConfirm} className="bg-rose-600 hover:bg-rose-700">Delete</Button>
              </DialogFooter>
            </DialogPanel>
          </Dialog>
        )}
      </AppShell>
    </AuthGuard>
  );
}
