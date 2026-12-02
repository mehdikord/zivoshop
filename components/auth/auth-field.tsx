"use client";

import type { LucideIcon } from "lucide-react";
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type AuthFieldProps = Omit<React.ComponentProps<"input">, "placeholder" | "dir"> & {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  /** Helper content under the field (e.g. a strength meter). */
  hint?: React.ReactNode;
  /** Element pinned to the end of the field (e.g. a show/hide toggle). */
  trailing?: React.ReactNode;
  /** Shows a check mark when the value is known to be valid. */
  valid?: boolean;
  dir?: "ltr" | "rtl";
  containerClassName?: string;
};

/**
 * Floating-label input used by the auth and account forms.
 * The label rests inside the field and floats up on focus / when filled;
 * the leading icon and border pick up the brand gold while focused.
 */
export function AuthField({
  id,
  label,
  icon: Icon,
  error,
  hint,
  trailing,
  valid,
  dir,
  className,
  containerClassName,
  ...props
}: AuthFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={cn("space-y-1.5", containerClassName)} data-auth-reveal>
      <div className="relative">
        <input
          id={id}
          placeholder=" "
          dir={dir}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "peer h-[3.6rem] w-full rounded-2xl border border-border bg-surface-secondary/35 pt-5 pr-12 pb-1.5 pl-12 text-[15px] font-semibold text-text outline-none transition-[border-color,background-color,box-shadow] duration-300",
            "hover:border-gold/70 focus:border-gold-dark focus:bg-surface focus:ring-4 focus:ring-gold/15",
            "aria-invalid:border-destructive/70 aria-invalid:ring-4 aria-invalid:ring-destructive/10",
            "disabled:cursor-not-allowed disabled:opacity-60",
            "autofill:shadow-[inset_0_0_0_1000px_var(--surface)]",
            dir === "ltr" && "text-right tracking-[0.08em]",
            className,
          )}
          {...props}
        />
        <label
          htmlFor={id}
          className={cn(
            "pointer-events-none absolute top-1/2 right-12 -translate-y-1/2 text-sm text-text-muted transition-all duration-200",
            "peer-focus:top-[1.1rem] peer-focus:text-[11px] peer-focus:font-bold peer-focus:text-gold-dark",
            "peer-[:not(:placeholder-shown)]:top-[1.1rem] peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-bold",
            "peer-aria-invalid:text-destructive",
          )}
        >
          {label}
        </label>
        <Icon
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-text-muted transition-colors duration-300 peer-focus:text-gold-dark peer-aria-invalid:text-destructive"
        />
        {trailing ? (
          <div className="absolute top-1/2 left-2 -translate-y-1/2">{trailing}</div>
        ) : valid ? (
          <span className="absolute top-1/2 left-3.5 grid size-6 -translate-y-1/2 animate-zivo-zoom-in place-items-center rounded-full bg-success text-white">
            <Check className="size-3.5" aria-hidden />
          </span>
        ) : null}
      </div>

      {error ? (
        <p
          id={errorId}
          className="flex animate-zivo-fade-down items-center gap-1.5 px-1 text-xs font-semibold text-destructive"
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
      {hint}
    </div>
  );
}

/** Show / hide toggle for password fields. */
export function PasswordToggle({
  shown,
  onToggle,
}: {
  shown: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "مخفی کردن گذرواژه" : "نمایش گذرواژه"}
      aria-pressed={shown}
      className="grid size-10 place-items-center rounded-xl text-text-muted transition-colors hover:bg-surface-secondary hover:text-text focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:outline-none"
    >
      {shown ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
    </button>
  );
}

/** Big gradient submit button with a light sweep and loading state. */
export function AuthSubmit({
  loading,
  label,
  loadingLabel,
}: {
  loading: boolean;
  label: string;
  loadingLabel: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="group relative flex h-14 w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-l from-primary via-primary-hover to-primary text-[15px] font-extrabold text-primary-foreground shadow-[0_18px_40px_-18px_rgb(80_41_9/0.8)] transition-all duration-300 hover:shadow-[0_22px_46px_-16px_rgb(80_41_9/0.9)] focus-visible:ring-4 focus-visible:ring-gold/40 focus-visible:outline-none active:scale-[0.99] disabled:cursor-wait disabled:opacity-85"
    >
      <span aria-hidden className="shine-sweep absolute inset-y-0 left-0 w-1/3 bg-white/15" />
      {loading ? (
        <>
          <Loader2 className="relative size-5 animate-spin" aria-hidden />
          <span className="relative">{loadingLabel}</span>
        </>
      ) : (
        <>
          <span className="relative">{label}</span>
          <span className="relative grid size-7 place-items-center rounded-full bg-gold text-primary transition-transform duration-500 ease-out-expo group-hover:-translate-x-1 group-hover:-rotate-12">
            <ArrowLeft className="size-4" aria-hidden />
          </span>
        </>
      )}
    </button>
  );
}

/** Inline server error banner with a short shake. */
export function AuthAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex animate-zivo-shake items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive-light px-4 py-3 text-sm font-semibold text-destructive"
    >
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-destructive text-white">
        <AlertCircle className="size-3.5" aria-hidden />
      </span>
      <span className="leading-6">{message}</span>
    </div>
  );
}
