"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { getCustomers } from "@/services/customer-service";
import { getTransactionsByCustomer } from "@/services/transaction-service";
import type { Customer } from "@/types/customer";
import type { Transaction } from "@/types/transaction";
import { formatCurrency } from "@/utils/format";
import { Plus, Search, Users, Wallet, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "react-hot-toast";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [search, setSearch] = useState("");
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const list = await getCustomers(search);
        setCustomers(list);
        const allTransactions: Transaction[] = [];
        for (const customer of list) {
          const txns = await getTransactionsByCustomer(customer.id);
          allTransactions.push(...txns);
        }
        setTransactions(allTransactions);
      } catch {
        toast.error("Unable to load dashboard data.");
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, [search, user]);

  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const outstandingBalance = customers.reduce((sum, customer) => sum + customer.balance, 0);
    const totalSales = transactions.filter((tx) => tx.type === "sale").reduce((sum, tx) => sum + tx.amount, 0);
    const totalPayments = transactions.filter((tx) => tx.type === "payment").reduce((sum, tx) => sum + tx.amount, 0);
    return { totalCustomers, outstandingBalance, totalSales, totalPayments };
  }, [customers, transactions]);

  if (loading || loadingData) {
    return (
      <AppShell title="Dashboard">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </AppShell>
    );
  }

  return (
    <AuthGuard>
      <AppShell title="Dashboard" actions={<Link href="/customers/new"><Button><Plus className="mr-2 h-4 w-4" />Add Customer</Button></Link>}>
        <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { title: "Total Customers", value: stats.totalCustomers, icon: Users },
            { title: "Outstanding Balance", value: formatCurrency(stats.outstandingBalance), icon: Wallet },
            { title: "Total Sales", value: formatCurrency(stats.totalSales), icon: ArrowUpCircle },
            { title: "Total Payments", value: formatCurrency(stats.totalPayments), icon: ArrowDownCircle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <div className="flex items-center justify-between">
                  <div>
                    <CardHeader title={item.title} />
                    <p className="text-2xl font-semibold">{item.value}</p>
                  </div>
                  <div className="rounded-2xl bg-sky-100 p-3 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <Card>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold">Customers</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">Search and manage customer balances instantly.</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950" placeholder="Search by name or phone" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3">Customer Name</th>
                  <th className="px-3 py-3">Phone</th>
                  <th className="px-3 py-3">Current Balance</th>
                  <th className="px-3 py-3">Transactions</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-500">No customers found yet.</td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="px-3 py-3 font-medium">{customer.name}</td>
                      <td className="px-3 py-3">{customer.phone || "—"}</td>
                      <td className="px-3 py-3">{formatCurrency(customer.balance)}</td>
                      <td className="px-3 py-3">{transactions.filter((tx) => tx.customerId === customer.id).length}</td>
                      <td className="px-3 py-3">
                        <div className="flex gap-2">
                          <Link href={`/customers/${customer.id}`} className="text-sm font-medium text-sky-600">View</Link>
                          <Link href={`/customers/${customer.id}?edit=1`} className="text-sm font-medium text-slate-600">Edit</Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
        </div>
      </AppShell>
    </AuthGuard>
  );
}
