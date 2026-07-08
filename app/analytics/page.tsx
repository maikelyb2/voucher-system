"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogFooter, DialogPanel } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth-context";
import { getCustomers } from "@/services/customer-service";
import { getAllTransactions, getAllExpenses, addExpense, updateExpense, deleteExpense } from "@/services/transaction-service";
import type { Customer } from "@/types/customer";
import type { Transaction, Expense, ExpenseInput } from "@/types/transaction";
import { formatCurrency, formatDate } from "@/utils/format";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";

interface ExpenseFormValues {
  customerId: string;
  type: "printing" | "other";
  amount: string;
  description: string;
  date: string;
}

export default function AnalyticsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [formValues, setFormValues] = useState<ExpenseFormValues>({
    customerId: "",
    type: "printing",
    amount: "",
    description: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ExpenseFormValues, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const txns = await getAllTransactions();
      const exps = await getAllExpenses();
      const allCustomers = await getCustomers();
      setTransactions(txns);
      setExpenses(exps);
      setCustomers(allCustomers);
      setLoadingData(false);
    };
    load();
  }, [user]);

  const totalSales = transactions
    .filter((t) => t.type === "sale")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalPayments = transactions
    .filter((t) => t.type === "payment")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const income = totalPayments - totalExpenses;

  const printingExpenses = expenses
    .filter((e) => e.type === "printing")
    .reduce((sum, e) => sum + e.amount, 0);

  const validate = () => {
    const nextErrors: Partial<Record<keyof ExpenseFormValues, string>> = {};
    if (!formValues.customerId) nextErrors.customerId = "Customer is required";
    if (!formValues.amount || Number(formValues.amount) <= 0) nextErrors.amount = "Amount must be greater than zero";
    if (!formValues.description.trim()) nextErrors.description = "Description is required";
    if (!formValues.date) nextErrors.date = "Date is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    const values: ExpenseInput = {
      customerId: formValues.customerId,
      type: formValues.type,
      amount: Number(formValues.amount),
      description: formValues.description.trim(),
      date: formValues.date,
    };

    setIsSubmitting(true);
    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, values);
        toast.success("Expense updated.");
      } else {
        await addExpense(values);
        toast.success("Expense recorded.");
      }
      dialogOpen && setDialogOpen(false);
      setEditingExpense(null);
      const txns = await getAllTransactions();
      const exps = await getAllExpenses();
      setTransactions(txns);
      setExpenses(exps);
      setFormValues({ customerId: "", type: "printing", amount: "", description: "", date: new Date().toISOString().slice(0, 10) });
      setErrors({});
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save expense.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDeleteConfirm = async () => {
    if (!deleteConfirmId) return;
    try {
      await deleteExpense(deleteConfirmId);
      toast.success("Expense deleted.");
      const txns = await getAllTransactions();
      const exps = await getAllExpenses();
      setTransactions(txns);
      setExpenses(exps);
      setDeleteConfirmId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete expense.");
    }
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setFormValues({
      customerId: expense.customerId,
      type: expense.type,
      amount: expense.amount.toString(),
      description: expense.description,
      date: expense.date,
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingExpense(null);
    setFormValues({ customerId: "", type: "printing", amount: "", description: "", date: new Date().toISOString().slice(0, 10) });
    setErrors({});
  };

  if (loadingData) {
    return <AppShell title="Analytics"><div className="h-40 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /></AppShell>;
  }

  return (
    <AuthGuard>
      <AppShell title="Analytics & Income" actions={<Button onClick={() => setDialogOpen(true)}><Plus className="mr-2 h-4 w-4" />New Expense</Button>}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div>
              <p className="text-sm text-slate-500">Total Sales</p>
              <p className="text-3xl font-semibold text-emerald-600">{formatCurrency(totalSales)}</p>
            </div>
          </Card>

          <Card>
            <div>
              <p className="text-sm text-slate-500">Payments Received</p>
              <p className="text-3xl font-semibold text-blue-600">{formatCurrency(totalPayments)}</p>
            </div>
          </Card>

          <Card>
            <div>
              <p className="text-sm text-slate-500">Total Expenses</p>
              <p className="text-3xl font-semibold text-rose-600">{formatCurrency(totalExpenses)}</p>
            </div>
          </Card>

          <Card>
            <div>
              <p className="text-sm text-slate-500">Net Income</p>
              <p className={`text-3xl font-semibold ${income >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                {formatCurrency(income)}
              </p>
            </div>
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <div className="mb-4">
              <h3 className="text-lg font-semibold">Expense Breakdown</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Printing costs</span>
                <span className="font-medium">{formatCurrency(printingExpenses)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                <span className="font-semibold">Total expenses</span>
                <span className="font-semibold">{formatCurrency(totalExpenses)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <div className="mb-4">
              <h3 className="text-lg font-semibold">Income Summary</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Payments received</span>
                <span className="font-medium text-blue-600">{formatCurrency(totalPayments)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Expenses paid</span>
                <span className="font-medium text-rose-600">-{formatCurrency(totalExpenses)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                <span className="font-semibold">Net income</span>
                <span className={`font-semibold ${income >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {formatCurrency(income)}
                </span>
              </div>
            </div>
          </Card>
        </div>

        <Card className="mt-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Expenses</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">Track your operating expenses.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Description</th>
                  <th className="px-3 py-3">Amount</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">No expenses recorded yet.</td></tr>
                ) : expenses.map((exp) => (
                  <tr key={exp.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-3 py-3">{formatDate(exp.date)}</td>
                    <td className="px-3 py-3">{customers.find((customer) => customer.id === exp.customerId)?.name || "Unknown customer"}</td>
                    <td className="px-3 py-3 capitalize">{exp.type}</td>
                    <td className="px-3 py-3">{exp.description}</td>
                    <td className="px-3 py-3 font-medium text-rose-600">-{formatCurrency(exp.amount)}</td>
                    <td className="px-3 py-3 flex gap-2">
                      <button onClick={() => openEditDialog(exp)} className="text-blue-600 hover:text-blue-700 dark:text-blue-400">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeleteConfirmId(exp.id)} className="text-rose-600 hover:text-rose-700 dark:text-rose-400">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
          <DialogPanel title={editingExpense ? "Edit Expense" : "New Expense"}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Customer</label>
                <select
                  value={formValues.customerId}
                  onChange={(e) => setFormValues((current) => ({ ...current, customerId: e.target.value }))}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>{customer.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Type</label>
                <select
                  value={formValues.type}
                  onChange={(e) => setFormValues((current) => ({ ...current, type: e.target.value as "printing" | "other" }))}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="printing">Printing</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <Input label="Amount" type="number" step="0.01" value={formValues.amount} onChange={(event) => setFormValues((current) => ({ ...current, amount: event.target.value }))} error={errors.amount} />
              <Input label="Description" value={formValues.description} onChange={(event) => setFormValues((current) => ({ ...current, description: event.target.value }))} error={errors.description} />
              <Input label="Date" type="date" value={formValues.date} onChange={(event) => setFormValues((current) => ({ ...current, date: event.target.value }))} error={errors.date} />
              <DialogFooter>
                <Button variant="secondary" type="button" onClick={closeDialog}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>{editingExpense ? "Update" : "Record Expense"}</Button>
              </DialogFooter>
            </form>
          </DialogPanel>
        </Dialog>

        {deleteConfirmId && (
          <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
            <DialogPanel title="Delete Expense">
              <p className="text-sm text-slate-600 dark:text-slate-300">Are you sure you want to delete this expense?</p>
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
