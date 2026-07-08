"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogFooter, DialogPanel } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { createCustomer, deleteCustomer, getCustomers, updateCustomer } from "@/services/customer-service";
import type { Customer } from "@/types/customer";
import { formatCurrency, formatDate } from "@/utils/format";
import { Plus, Search, Trash2, Pencil } from "lucide-react";
import { toast } from "react-hot-toast";

interface CustomerFormValues {
  name: string;
  phone: string;
  notes: string;
  balance: string;
}

export default function CustomersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loadingData, setLoadingData] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [formValues, setFormValues] = useState<CustomerFormValues>({
    name: "",
    phone: "",
    notes: "",
    balance: "0",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerFormValues, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  const loadCustomers = useCallback(async () => {
    setLoadingData(true);
    const list = await getCustomers(search);
    setCustomers(list);
    setLoadingData(false);
  }, [search]);

  useEffect(() => {
    if (!user) return;

    const timer = window.setTimeout(() => {
      void loadCustomers();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadCustomers, user]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormValues({ name: "", phone: "", notes: "", balance: "0" });
    setErrors({});
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setEditingId(customer.id);
    setFormValues({ name: customer.name, phone: customer.phone || "", notes: customer.notes || "", balance: String(customer.balance) });
    setErrors({});
    setIsDialogOpen(true);
  };

  const validate = () => {
    const nextErrors: Partial<Record<keyof CustomerFormValues, string>> = {};
    if (!formValues.name.trim()) nextErrors.name = "Name is required";
    if (!formValues.balance || Number(formValues.balance) < 0) nextErrors.balance = "Balance cannot be negative";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    const values = {
      name: formValues.name.trim(),
      phone: formValues.phone.trim(),
      notes: formValues.notes.trim(),
      balance: Number(formValues.balance),
    };
    try {
      if (editingId) {
        await updateCustomer(editingId, values);
        toast.success("Customer updated.");
      } else {
        await createCustomer(values);
        toast.success("Customer created.");
      }
      setIsDialogOpen(false);
      setFormValues({ name: "", phone: "", notes: "", balance: "0" });
      setErrors({});
      await loadCustomers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteCustomer(confirmDeleteId);
      toast.success("Customer deleted.");
      await loadCustomers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Deletion failed.");
    } finally {
      setConfirmDeleteId(null);
    }
  };

  if (loading || loadingData) {
    return (
      <AppShell title="Customers" actions={<Button onClick={handleOpenCreate}><Plus className="mr-2 h-4 w-4" />Add Customer</Button>}>
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </AppShell>
    );
  }

  return (
    <AuthGuard>
      <AppShell title="Customers" actions={<Button onClick={handleOpenCreate}><Plus className="mr-2 h-4 w-4" />Add Customer</Button>}>
        <div className="space-y-6">
        <Card>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold">Customer Ledger</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">Create, edit, and delete café customer accounts.</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950" placeholder="Search name or phone" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Phone</th>
                  <th className="px-3 py-3">Balance</th>
                  <th className="px-3 py-3">Created</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-500">No customers yet.</td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer.id} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="px-3 py-3 font-medium">{customer.name}</td>
                      <td className="px-3 py-3">{customer.phone || "—"}</td>
                      <td className="px-3 py-3">{formatCurrency(customer.balance)}</td>
                      <td className="px-3 py-3">{formatDate(customer.createdAt)}</td>
                      <td className="px-3 py-3">
                        <div className="flex gap-3">
                          <Link href={`/customers/${customer.id}`} className="font-medium text-sky-600">View</Link>
                          <button onClick={() => handleOpenEdit(customer)} className="font-medium text-slate-600 dark:text-slate-300"><Pencil className="mr-1 inline h-4 w-4" />Edit</button>
                          <button onClick={() => setConfirmDeleteId(customer.id)} className="font-medium text-rose-600"><Trash2 className="mr-1 inline h-4 w-4" />Delete</button>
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogPanel title={editingId ? "Edit Customer" : "Add Customer"}>
          <form onSubmit={onSubmit} className="space-y-4">
            <Input label="Customer Name" placeholder="Jane Doe" value={formValues.name} onChange={(event) => setFormValues((current) => ({ ...current, name: event.target.value }))} error={errors.name} />
            <Input label="Phone" placeholder="0712345678" value={formValues.phone} onChange={(event) => setFormValues((current) => ({ ...current, phone: event.target.value }))} error={errors.phone} />
            <Textarea label="Notes" placeholder="Any special notes..." value={formValues.notes} onChange={(event) => setFormValues((current) => ({ ...current, notes: event.target.value }))} error={errors.notes} />
            <Input label="Opening Balance" type="number" step="0.01" value={formValues.balance} onChange={(event) => setFormValues((current) => ({ ...current, balance: event.target.value }))} error={errors.balance} />
            <DialogFooter>
              <Button variant="secondary" type="button" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>{editingId ? "Save Changes" : "Create Customer"}</Button>
            </DialogFooter>
          </form>
        </DialogPanel>
      </Dialog>

      <Dialog open={Boolean(confirmDeleteId)} onOpenChange={(value) => !value && setConfirmDeleteId(null)}>
        <DialogPanel title="Delete Customer">
          <p className="text-sm text-slate-600 dark:text-slate-300">This action permanently removes the customer and associated transactions. Continue?</p>
          <DialogFooter>
            <Button variant="secondary" type="button" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
            <Button variant="danger" type="button" onClick={onDelete}>Delete</Button>
          </DialogFooter>
        </DialogPanel>
      </Dialog>
      </AppShell>
    </AuthGuard>
  );
}
