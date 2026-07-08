"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { getCustomers } from "@/services/customer-service";
import { getTransactionsByCustomer } from "@/services/transaction-service";
import type { Customer } from "@/types/customer";
import type { Transaction } from "@/types/transaction";
import { formatCurrency, formatDate } from "@/utils/format";
import { toast } from "react-hot-toast";

export default function TransactionsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const list = await getCustomers();
        setCustomers(list);
        const all: Transaction[] = [];
        for (const customer of list) {
          const txns = await getTransactionsByCustomer(customer.id);
          all.push(...txns);
        }
        setTransactions(all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      } catch {
        toast.error("Unable to load transactions.");
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, [user]);

  const customerMap = useMemo(() => new Map(customers.map((customer) => [customer.id, customer.name])), [customers]);

  if (loading || loadingData) {
    return <AppShell title="Transactions"><div className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /></AppShell>;
  }

  return (
    <AuthGuard>
      <AppShell title="Transactions">
        <Card>
        <div className="mb-4">
          <h3 className="text-lg font-semibold">Recent Activity</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">A complete record of sales and payments.</p>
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
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-500">No transactions yet.</td></tr>
              ) : transactions.map((tx) => (
                <tr key={tx.id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-3 py-3">{formatDate(tx.date)}</td>
                  <td className="px-3 py-3">{customerMap.get(tx.customerId) || "Unknown"}</td>
                  <td className="px-3 py-3">{tx.type === "sale" ? "Sale" : "Payment"}</td>
                  <td className="px-3 py-3">{tx.description}</td>
                  <td className={`px-3 py-3 font-medium ${tx.type === "sale" ? "text-emerald-600" : "text-rose-600"}`}>{tx.type === "sale" ? "+" : "-"}{formatCurrency(tx.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </Card>
      </AppShell>
    </AuthGuard>
  );
}
