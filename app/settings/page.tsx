"use client";

import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { useTheme } from "@/hooks/use-theme";
import { Moon, Sun } from "lucide-react";

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <AuthGuard>
      <AppShell title="Settings">
        <Card className="max-w-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Appearance</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">Switch between light and dark mode.</p>
          </div>
          <button onClick={toggleTheme} className="rounded-2xl border border-slate-300 p-3 dark:border-slate-700">
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
        </Card>
      </AppShell>
    </AuthGuard>
  );
}
