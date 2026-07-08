import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Customer, CustomerInput } from "@/types/customer";

const customerCollection = () => (db ? collection(db, "customers") : null);

export async function createCustomer(input: CustomerInput): Promise<string> {
  if (!db) throw new Error("Firebase is not configured.");

  const payload = {
    name: input.name.trim(),
    phone: input.phone?.trim() || "",
    notes: input.notes?.trim() || "",
    balance: Number(input.balance ?? 0),
    createdAt: new Date().toISOString(),
  };

  const ref = await addDoc(customerCollection()!, payload);
  return ref.id;
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  const ref = doc(db, "customers", id);
  await updateDoc(ref, {
    name: input.name.trim(),
    phone: input.phone?.trim() || "",
    notes: input.notes?.trim() || "",
    balance: Number(input.balance ?? 0),
  });
}

export async function deleteCustomer(id: string): Promise<void> {
  if (!db) throw new Error("Firebase is not configured.");

  await deleteDoc(doc(db, "customers", id));
}

export async function getCustomer(id: string): Promise<Customer | null> {
  if (!db) throw new Error("Firebase is not configured.");

  const snapshot = await getDoc(doc(db, "customers", id));
  if (!snapshot.exists()) return null;

  return { id: snapshot.id, ...(snapshot.data() as Omit<Customer, "id">) };
}

export async function getCustomers(search = ""): Promise<Customer[]> {
  if (!db) throw new Error("Firebase is not configured.");

  const q = query(customerCollection()!, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  const customers = snapshot.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Customer, "id">) }));
  if (!search.trim()) return customers;

  const needle = search.toLowerCase();
  return customers.filter((customer) => {
    const name = customer.name?.toLowerCase() || "";
    const phone = customer.phone?.toLowerCase() || "";
    return name.includes(needle) || phone.includes(needle);
  });
}
