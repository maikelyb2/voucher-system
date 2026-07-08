import { forwardRef } from "react";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, error, className = "", ...props }, ref) {
  return (
    <label className="block text-sm">
      {label ? <span className="mb-2 block font-medium text-slate-700 dark:text-slate-200">{label}</span> : null}
      <textarea
        ref={ref}
        className={`min-h-24 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 ${error ? "border-rose-500" : ""} ${className}`}
        {...props}
      />
      {error ? <span className="mt-1 block text-xs text-rose-500">{error}</span> : null}
    </label>
  );
});
