import { forwardRef } from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className = "", variant = "primary", ...props }, ref) {
  const baseClass = "inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition";
  const variants = {
    primary: "bg-sky-600 text-white hover:bg-sky-700",
    secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  };

  return <button ref={ref} className={`${baseClass} ${variants[variant]} ${className}`} {...props} />;
});
