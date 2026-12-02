"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Lock, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth-store";
import { toEnglishDigits } from "@/lib/utils";
import {
  AuthAlert,
  AuthField,
  AuthSubmit,
  PasswordToggle,
} from "@/components/auth/auth-field";

const MOBILE_RE = /^09\d{9}$/;

/**
 * Login form (PRD §28, §50, §55): mobile (LTR digits) + password with
 * show/hide, inline validation, server error banner, redirect on success.
 */
export function LoginForm() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ mobile?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  function validate(): boolean {
    const next: typeof errors = {};
    const normalized = toEnglishDigits(mobile);
    if (!normalized) next.mobile = "شماره موبایل الزامی است";
    else if (!MOBILE_RE.test(normalized)) next.mobile = "شماره موبایل معتبر نیست";
    if (!password) next.password = "گذرواژه الزامی است";
    else if (password.length < 6) next.password = "گذرواژه باید حداقل ۶ کاراکتر باشد";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setServerError("");

    const result = await login(toEnglishDigits(mobile), password);
    setLoading(false);

    if (result.success) {
      toast.success(result.message);
      // Read at submit time (no useSearchParams → no Suspense boundary needed).
      const redirect = new URLSearchParams(window.location.search).get("redirect");
      router.push((redirect && redirect.startsWith("/") ? redirect : "/") as Route);
    } else {
      setServerError(result.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError ? <AuthAlert key={serverError} message={serverError} /> : null}

      <AuthField
        id="login-mobile"
        label="شماره موبایل"
        icon={Smartphone}
        type="tel"
        dir="ltr"
        inputMode="numeric"
        autoComplete="tel"
        maxLength={11}
        value={mobile}
        valid={MOBILE_RE.test(mobile)}
        error={errors.mobile}
        onChange={(e) => {
          setMobile(toEnglishDigits(e.target.value).replace(/\D/g, ""));
          if (errors.mobile) setErrors((p) => ({ ...p, mobile: undefined }));
          if (serverError) setServerError("");
        }}
      />

      <AuthField
        id="login-password"
        label="گذرواژه"
        icon={Lock}
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        value={password}
        error={errors.password}
        trailing={
          <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((p) => !p)} />
        }
        onChange={(e) => {
          setPassword(e.target.value);
          if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
          if (serverError) setServerError("");
        }}
      />

      <div className="pt-2" data-auth-reveal>
        <AuthSubmit loading={loading} label="ورود به حساب" loadingLabel="در حال ورود..." />
      </div>
    </form>
  );
}
