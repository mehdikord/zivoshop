"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Check, Lock, ShieldCheck, Smartphone, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth-store";
import { toEnglishDigits } from "@/lib/utils";
import {
  AuthAlert,
  AuthField,
  AuthSubmit,
  PasswordToggle,
} from "@/components/auth/auth-field";
import { PasswordStrength } from "@/components/auth/password-strength";

const MOBILE_RE = /^09\d{9}$/;

type Errors = {
  name?: string;
  mobile?: string;
  password?: string;
  confirmPassword?: string;
};

/**
 * Register form (PRD §28, §50, §55): name, mobile (LTR), password with a
 * live strength meter, confirmation with match check, auto-login.
 */
export function RegisterForm() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  function validate(): boolean {
    const next: Errors = {};
    if (!name.trim()) next.name = "نام الزامی است";
    else if (name.trim().length < 2) next.name = "نام باید حداقل ۲ کاراکتر باشد";

    const normalizedMobile = toEnglishDigits(mobile);
    if (!normalizedMobile) next.mobile = "شماره موبایل الزامی است";
    else if (!MOBILE_RE.test(normalizedMobile)) next.mobile = "شماره موبایل معتبر نیست";

    if (!password) next.password = "گذرواژه الزامی است";
    else if (password.length < 6) next.password = "گذرواژه باید حداقل ۶ کاراکتر باشد";

    if (!confirmPassword) next.confirmPassword = "تأیید گذرواژه الزامی است";
    else if (password !== confirmPassword) next.confirmPassword = "گذرواژه‌ها مطابقت ندارند";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || !validate()) return;
    setLoading(true);
    setServerError("");

    const result = await register(name.trim(), toEnglishDigits(mobile), password);
    setLoading(false);

    if (result.success) {
      toast.success(result.message);
      router.push("/" as Route);
    } else {
      setServerError(result.message);
    }
  }

  function clearField(field: keyof Errors) {
    if (errors[field]) setErrors((p) => ({ ...p, [field]: undefined }));
    if (serverError) setServerError("");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError ? <AuthAlert key={serverError} message={serverError} /> : null}

      <AuthField
        id="reg-name"
        label="نام و نام خانوادگی"
        icon={UserRound}
        autoComplete="name"
        value={name}
        valid={name.trim().length >= 2}
        error={errors.name}
        onChange={(e) => {
          setName(e.target.value);
          clearField("name");
        }}
      />

      <AuthField
        id="reg-mobile"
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
          clearField("mobile");
        }}
      />

      <AuthField
        id="reg-password"
        label="گذرواژه (حداقل ۶ کاراکتر)"
        icon={Lock}
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        value={password}
        error={errors.password}
        hint={<PasswordStrength value={password} />}
        trailing={
          <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((p) => !p)} />
        }
        onChange={(e) => {
          setPassword(e.target.value);
          clearField("password");
        }}
      />

      <AuthField
        id="reg-confirm"
        label="تکرار گذرواژه"
        icon={ShieldCheck}
        type={showConfirm ? "text" : "password"}
        autoComplete="new-password"
        value={confirmPassword}
        error={errors.confirmPassword}
        trailing={
          <div className="flex items-center gap-1">
            {confirmPassword && confirmPassword === password ? (
              <span
                className="grid size-5 animate-zivo-zoom-in place-items-center rounded-full bg-success text-white"
                title="گذرواژه‌ها مطابقت دارند"
              >
                <Check className="size-3" aria-hidden />
                <span className="sr-only">گذرواژه‌ها مطابقت دارند</span>
              </span>
            ) : null}
            <PasswordToggle shown={showConfirm} onToggle={() => setShowConfirm((p) => !p)} />
          </div>
        }
        onChange={(e) => {
          setConfirmPassword(e.target.value);
          clearField("confirmPassword");
        }}
      />

      <div className="pt-2" data-auth-reveal>
        <AuthSubmit loading={loading} label="ساخت حساب کاربری" loadingLabel="در حال ساخت حساب..." />
      </div>
    </form>
  );
}
