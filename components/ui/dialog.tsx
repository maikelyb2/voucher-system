"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

interface DialogContextValue {
  open: boolean;
  setOpen: (value: boolean) => void;
}

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

export function Dialog({ children, open, onOpenChange }: { children: React.ReactNode; open: boolean; onOpenChange: (value: boolean) => void }) {
  return (
    <DialogContext.Provider value={{ open, setOpen: onOpenChange }}>
      {open ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">{children}</div> : null}
    </DialogContext.Provider>
  );
}

export function DialogPanel({ children, title }: { children: React.ReactNode; title: string }) {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("DialogPanel must be used within Dialog");

  return (
    <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <button onClick={() => ctx.setOpen(false)} className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="h-4 w-4" />
        </button>
      </div>
      {children}
    </div>
  );
}

export function DialogFooter({ children }: { children: React.ReactNode }) {
  return <div className="mt-6 flex justify-end gap-3">{children}</div>;
}
