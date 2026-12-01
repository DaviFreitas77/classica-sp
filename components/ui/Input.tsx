"use client";

import { type InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className = "", ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium"
          style={{ color: "var(--text-primary)" }}
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={[
          "w-full rounded-lg border px-4 py-2.5 text-sm bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-gold)] transition-all",
          error
            ? "border-[var(--accent-crimson)]"
            : "border-[var(--border)] hover:border-[var(--text-muted)]",
          className,
        ].join(" ")}
        {...props}
      />
      {error && (
        <p className="text-xs" style={{ color: "var(--accent-crimson)" }}>
          {error}
        </p>
      )}
    </div>
  )
);

Input.displayName = "Input";
export { Input };
