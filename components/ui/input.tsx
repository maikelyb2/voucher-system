import { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, className = "", icon, ...props }, ref) {
  return (
    <label className="block text-sm">
      {label ? <span className="mb-2 block font-medium text-slate-700 dark:text-slate-200">{label}</span> : null}
      <div className="relative">
        {icon ? <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span> : null}
        <input
          ref={ref}
          className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 ${error ? "border-rose-500" : ""} ${icon ? "pl-10" : ""} ${className}`}
          {...props}
        />
      </div>
      {error ? <span className="mt-1 block text-xs text-rose-500">{error}</span> : null}
    </label>
  );
});
