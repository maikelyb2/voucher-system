"use client";

import { AuthProvider } from "@/contexts/auth-context";
import { Toaster } from "react-hot-toast";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          className: "!bg-slate-900 !text-white",
          duration: 3500,
        }}
      />
      {children}
    </AuthProvider>
  );
}
