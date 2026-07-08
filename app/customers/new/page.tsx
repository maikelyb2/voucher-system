"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { createCustomer } from "@/services/customer-service";
import { toast } from "react-hot-toast";

type CustomerFormValues = {
  name: string;
  phone: string;
  notes: string;
  balance: string;
};

export default function NewCustomerPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [formValues, setFormValues] = useState<CustomerFormValues>({
    name: "",
    phone: "",
    notes: "",
    balance: "0",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerFormValues, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const validate = () => {
    const nextErrors: Partial<Record<keyof CustomerFormValues, string>> = {};
    if (!formValues.name.trim()) nextErrors.name = "Name is required";
    if (formValues.balance && Number(formValues.balance) < 0) nextErrors.balance = "Balance cannot be negative";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      await createCustomer({
        name: formValues.name.trim(),
        phone: formValues.phone.trim(),
        notes: formValues.notes.trim(),
        balance: Number(formValues.balance || 0),
      });
      toast.success("Customer created.");
      router.push("/customers");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create customer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthGuard>
      <AppShell title="Add Customer">
        <Card className="mx-auto max-w-2xl">
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="Customer Name"
              placeholder="Jane Doe"
              value={formValues.name}
              onChange={(event) => setFormValues((current) => ({ ...current, name: event.target.value }))}
              error={errors.name}
            />
            <Input
              label="Phone"
              placeholder="0712345678"
              value={formValues.phone}
              onChange={(event) => setFormValues((current) => ({ ...current, phone: event.target.value }))}
              error={errors.phone}
            />
            <Textarea
              label="Notes"
              placeholder="Notes about the customer"
              value={formValues.notes}
              onChange={(event) => setFormValues((current) => ({ ...current, notes: event.target.value }))}
              error={errors.notes}
            />
            <Input
              label="Opening Balance"
              type="number"
              step="0.01"
              value={formValues.balance}
              onChange={(event) => setFormValues((current) => ({ ...current, balance: event.target.value }))}
              error={errors.balance}
            />
            <div className="flex gap-3">
              <Button type="button" variant="secondary" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Create Customer"}
              </Button>
            </div>
          </form>
        </Card>
      </AppShell>
    </AuthGuard>
  );
}
