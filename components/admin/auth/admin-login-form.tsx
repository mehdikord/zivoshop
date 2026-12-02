"use client";

import { useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { cn, toEnglishDigits } from "@/lib/utils";

type FieldErrors = { mobile?: string; password?: string };
type Status = "idle" | "submitting" | "success";

const MOBILE_PATTERN = /^09\d{9}$/;

function validate(mobile: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!mobile) errors.mobile = "شماره موبایل را وارد کنید";
  else if (!MOBILE_PATTERN.test(mobile))
    errors.mobile = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود";
  if (!password) errors.password = "گذرواژه را وارد کنید";
  return errors;
}

export function AdminLoginForm({ nextPath }: { nextPath: string }) {
  const id = useId();
  const mobileRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  const busy = status !== "idle";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;

    const normalizedMobile = toEnglishDigits(mobile);
    const nextErrors = validate(normalizedMobile, password);
    setErrors(nextErrors);
    setFormError(null);

    if (nextErrors.mobile) return mobileRef.current?.focus();
    if (nextErrors.password) return passwordRef.current?.focus();

    setStatus("submitting");

    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: normalizedMobile, password }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        setStatus("success");
        toast.success("خوش آمدید! در حال انتقال به پنل…");
        // Full navigation so the server layout picks up the new auth cookie.
        window.location.assign(nextPath);
        return;
      }

      setStatus("idle");
      setFormError(data?.message || "ورود ناموفق بود. دوباره تلاش کنید.");
      setPassword("");
      passwordRef.current?.focus();
    } catch {
      setStatus("idle");
      setFormError("ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.");
    }
  };

  const syncCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(e.getModifierState?.("CapsLock") ?? false);

  return (
    <div>
      {/* Heading */}
      <div className="mb-8">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-[#7e4f20] text-gold-light shadow-[var(--shadow-gold)] ring-4 ring-gold/15 dark:from-[#6b3a12] dark:to-[#3d1f08]">
          <KeyRound className="h-6 w-6" />
        </span>
        <h1 className="mt-6 text-[1.75rem] leading-tight font-extrabold text-text">
          ورود به پنل مدیریت
        </h1>
        <p className="mt-2 text-sm leading-7 text-text-secondary">
          برای ادامه، شماره موبایل و گذرواژه‌ی حساب مدیریتی خود را وارد کنید.
        </p>
      </div>

      {/* Card */}
      <div className="rounded-3xl border border-border/80 bg-surface/85 p-6 shadow-[var(--shadow-soft-lg)] backdrop-blur-xl sm:p-8">
        {formError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive-light px-3.5 py-3 text-sm text-destructive animate-zivo-fade-in"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="leading-6">{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Mobile */}
          <div>
            <label
              htmlFor={`${id}-mobile`}
              className="mb-2 block text-sm font-semibold text-text"
            >
              شماره موبایل
            </label>
            <div className="group relative">
              <Smartphone
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-1/2 right-4 h-[18px] w-[18px] -translate-y-1/2 transition-colors",
                  errors.mobile
                    ? "text-destructive"
                    : "text-text-muted group-focus-within:text-gold-dark"
                )}
              />
              <input
                ref={mobileRef}
                id={`${id}-mobile`}
                name="mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="username"
                autoFocus
                dir="ltr"
                maxLength={11}
                placeholder="09120000000"
                value={mobile}
                disabled={busy}
                aria-invalid={!!errors.mobile}
                aria-describedby={errors.mobile ? `${id}-mobile-error` : undefined}
                onChange={(e) => {
                  setMobile(toEnglishDigits(e.target.value).replace(/\D/g, ""));
                  if (errors.mobile) setErrors((p) => ({ ...p, mobile: undefined }));
                }}
                className={cn(
                  "h-12 w-full rounded-xl border bg-background/60 pr-12 pl-4 text-left text-[15px] tracking-[0.08em] text-text transition-all placeholder:tracking-normal placeholder:text-text-muted/70",
                  "focus:bg-surface focus:outline-none focus:ring-4 disabled:opacity-60",
                  errors.mobile
                    ? "border-destructive/60 focus:border-destructive focus:ring-destructive/15"
                    : "border-border hover:border-gold/60 focus:border-gold-dark focus:ring-gold/20"
                )}
              />
            </div>
            {errors.mobile && (
              <p id={`${id}-mobile-error`} className="mt-1.5 text-xs text-destructive">
                {errors.mobile}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor={`${id}-password`}
              className="mb-2 block text-sm font-semibold text-text"
            >
              گذرواژه
            </label>
            <div className="group relative">
              <Lock
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-1/2 right-4 h-[18px] w-[18px] -translate-y-1/2 transition-colors",
                  errors.password
                    ? "text-destructive"
                    : "text-text-muted group-focus-within:text-gold-dark"
                )}
              />
              <input
                ref={passwordRef}
                id={`${id}-password`}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                dir="ltr"
                placeholder="••••••••"
                value={password}
                disabled={busy}
                aria-invalid={!!errors.password}
                aria-describedby={
                  [errors.password && `${id}-password-error`, capsLock && `${id}-caps`]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                onKeyDown={syncCapsLock}
                onKeyUp={syncCapsLock}
                onBlur={() => setCapsLock(false)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                }}
                className={cn(
                  "h-12 w-full rounded-xl border bg-background/60 pr-12 pl-12 text-left text-[15px] text-text transition-all placeholder:text-text-muted/70",
                  "focus:bg-surface focus:outline-none focus:ring-4 disabled:opacity-60",
                  errors.password
                    ? "border-destructive/60 focus:border-destructive focus:ring-destructive/15"
                    : "border-border hover:border-gold/60 focus:border-gold-dark focus:ring-gold/20"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "پنهان کردن گذرواژه" : "نمایش گذرواژه"}
                aria-pressed={showPassword}
                className="absolute top-1/2 left-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-secondary hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? (
                  <EyeOff className="h-[18px] w-[18px]" />
                ) : (
                  <Eye className="h-[18px] w-[18px]" />
                )}
              </button>
            </div>
            {errors.password && (
              <p id={`${id}-password-error`} className="mt-1.5 text-xs text-destructive">
                {errors.password}
              </p>
            )}
            {capsLock && (
              <p
                id={`${id}-caps`}
                className="mt-1.5 flex items-center gap-1.5 text-xs text-warning"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                Caps Lock روشن است
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={busy}
            className={cn(
              "group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-[15px] font-bold transition-all",
              "bg-gradient-to-l from-primary via-[#6b3a12] to-primary text-primary-foreground shadow-[var(--shadow-gold)]",
              "hover:-translate-y-px hover:shadow-[0_14px_30px_-12px_rgb(160_111_57/0.55)] active:translate-y-0",
              "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/30",
              "disabled:cursor-not-allowed disabled:hover:translate-y-0",
              "dark:from-gold dark:via-gold-light dark:to-gold dark:text-[#241a12]",
              status === "success" && "from-success via-success to-success dark:from-success dark:via-success dark:to-success dark:text-white"
            )}
          >
            {/* Sheen */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100"
            />
            {status === "submitting" ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                در حال بررسی…
              </>
            ) : status === "success" ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                ورود موفق، در حال انتقال…
              </>
            ) : (
              <>
                ورود به پنل
                <ArrowLeft className="h-[18px] w-[18px] transition-transform group-hover:-translate-x-1" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex items-start gap-2.5 border-t border-dashed border-border pt-5 text-xs leading-6 text-text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" />
          <span>
            این بخش مخصوص مدیران فروشگاه است. ورودهای موفق و تلاش‌های ناموفق
            در گزارش فعالیت‌ها ثبت می‌شوند.
          </span>
        </div>
      </div>
    </div>
  );
}
