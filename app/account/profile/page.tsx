"use client";

import { useRef, useState } from "react";
import {
  Loader2,
  Lock,
  Mail,
  Save,
  ShieldCheck,
  Smartphone,
  KeyRound,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth-store";
import { useStaggerReveal } from "@/hooks/use-stagger-reveal";
import { AuthField, PasswordToggle } from "@/components/auth/auth-field";
import { PasswordStrength } from "@/components/auth/password-strength";
import { UserAvatar } from "@/components/account/user-avatar";
import { cn } from "@/lib/utils";

const CARD = "rounded-[1.6rem] bg-surface p-5 ring-1 ring-border/60 sm:p-7";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SectionHead({
  id,
  icon: Icon,
  title,
  text,
}: {
  id: string;
  icon: typeof UserRound;
  title: string;
  text: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gold-light/60 text-gold-dark">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <h2 id={id} className="text-base font-extrabold text-text">{title}</h2>
        <p className="mt-0.5 text-xs leading-6 text-text-secondary">{text}</p>
      </div>
    </div>
  );
}

function SubmitButton({
  loading,
  disabled,
  children,
}: {
  loading: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-extrabold text-primary-foreground shadow-[0_14px_30px_-16px_rgb(80_41_9/0.8)] transition-all hover:bg-primary-hover focus-visible:ring-4 focus-visible:ring-gold/40 focus-visible:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 max-sm:w-full"
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
      {children}
    </button>
  );
}

/**
 * Profile page (PRD §32): personal info (name, read-only mobile, email)
 * saved through PATCH /api/auth/me, and a password change form.
 */
export default function AccountProfile() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const root = useRef<HTMLDivElement>(null);
  useStaggerReveal(root);

  /* ---------- Personal info ---------- */
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [infoErrors, setInfoErrors] = useState<{ name?: string; email?: string }>({});
  const [savingInfo, setSavingInfo] = useState(false);

  const dirty = name.trim() !== (user?.name ?? "") || email.trim() !== (user?.email ?? "");

  async function saveInfo(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof infoErrors = {};
    if (name.trim().length < 2) errs.name = "نام باید حداقل ۲ کاراکتر باشد";
    if (email.trim() && !EMAIL_RE.test(email.trim())) errs.email = "ایمیل معتبر نیست";
    setInfoErrors(errs);
    if (Object.keys(errs).length > 0 || !dirty) return;

    setSavingInfo(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const data = await res.json();
      if (data.success && data.data?.user) {
        setUser(data.data.user);
        setName(data.data.user.name);
        setEmail(data.data.user.email ?? "");
        toast.success(data.message || "اطلاعات حساب به‌روزرسانی شد");
      } else if (data.field === "name" || data.field === "email") {
        setInfoErrors({ [data.field]: data.message });
      } else {
        toast.error(data.message || "ذخیره اطلاعات انجام نشد");
      }
    } catch {
      toast.error("خطای شبکه؛ دوباره تلاش کنید");
    } finally {
      setSavingInfo(false);
    }
  }

  /* ---------- Password ---------- */
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [pwErrors, setPwErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [savingPw, setSavingPw] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof pwErrors = {};
    if (!current) errs.current = "گذرواژه فعلی الزامی است";
    if (!next) errs.next = "گذرواژه جدید الزامی است";
    else if (next.length < 6) errs.next = "گذرواژه جدید باید حداقل ۶ کاراکتر باشد";
    else if (next === current) errs.next = "گذرواژه جدید باید با گذرواژه فعلی متفاوت باشد";
    if (next && next !== confirm) errs.confirm = "گذرواژه‌ها مطابقت ندارند";
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("گذرواژه با موفقیت تغییر کرد");
        setCurrent("");
        setNext("");
        setConfirm("");
      } else if (res.status === 401 && data.message?.includes("فعلی")) {
        setPwErrors({ current: data.message });
      } else {
        toast.error(data.message || "خطا در تغییر گذرواژه");
      }
    } catch {
      toast.error("خطای شبکه؛ دوباره تلاش کنید");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div ref={root} className="space-y-5">
      {/* Identity */}
      <section
        data-reveal
        className="relative isolate flex flex-col items-center gap-4 overflow-hidden rounded-[1.8rem] bg-gradient-to-l from-gold-light/50 via-surface to-surface p-6 text-center ring-1 ring-gold/25 sm:flex-row sm:text-right"
      >
        <span
          aria-hidden
          dir="ltr"
          className="absolute -bottom-8 left-4 -z-10 font-serif text-[7rem] leading-none text-gold/15 italic select-none"
        >
          Zivo
        </span>
        <UserAvatar name={user?.name} size="xl" />
        <div className="min-w-0">
          <p className="text-xl font-black text-primary">{user?.name}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-text-secondary ring-1 ring-border/70">
              <Smartphone className="size-3.5" aria-hidden />
              <span dir="ltr">{user?.mobile}</span>
            </span>
            {user?.email ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-text-secondary ring-1 ring-border/70">
                <Mail className="size-3.5" aria-hidden />
                <span dir="ltr">{user.email}</span>
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* Personal info */}
        <section data-reveal className={CARD} aria-labelledby="profile-info">
          <SectionHead
            id="profile-info"
            icon={UserRound}
            title="اطلاعات شخصی"
            text="نام شما روی سفارش‌ها و فاکتورها نمایش داده می‌شود."
          />
          <form onSubmit={saveInfo} noValidate className="space-y-4">
            <AuthField
              id="profile-name"
              label="نام و نام خانوادگی"
              icon={UserRound}
              autoComplete="name"
              value={name}
              error={infoErrors.name}
              onChange={(e) => {
                setName(e.target.value);
                if (infoErrors.name) setInfoErrors((p) => ({ ...p, name: undefined }));
              }}
            />
            <AuthField
              id="profile-mobile"
              label="شماره موبایل (غیرقابل تغییر)"
              icon={Smartphone}
              dir="ltr"
              value={user?.mobile ?? ""}
              disabled
              readOnly
            />
            <AuthField
              id="profile-email"
              label="ایمیل (اختیاری)"
              icon={Mail}
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              error={infoErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (infoErrors.email) setInfoErrors((p) => ({ ...p, email: undefined }));
              }}
            />
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <SubmitButton loading={savingInfo} disabled={!dirty}>
                ذخیره تغییرات
              </SubmitButton>
              {dirty && !savingInfo ? (
                <button
                  type="button"
                  onClick={() => {
                    setName(user?.name ?? "");
                    setEmail(user?.email ?? "");
                    setInfoErrors({});
                  }}
                  className="text-xs font-bold text-text-muted hover:text-text max-sm:w-full"
                >
                  انصراف
                </button>
              ) : null}
            </div>
          </form>
        </section>

        {/* Security */}
        <section id="security" data-reveal className={cn(CARD, "scroll-mt-28")} aria-labelledby="profile-security">
          <SectionHead
            id="profile-security"
            icon={ShieldCheck}
            title="امنیت حساب"
            text="برای امنیت بیشتر از گذرواژه‌ای ترکیبی از حروف، عدد و نماد استفاده کنید."
          />
          <form onSubmit={changePassword} noValidate className="space-y-4">
            <AuthField
              id="pw-current"
              label="گذرواژه فعلی"
              icon={KeyRound}
              type={show.current ? "text" : "password"}
              autoComplete="current-password"
              value={current}
              error={pwErrors.current}
              trailing={
                <PasswordToggle
                  shown={show.current}
                  onToggle={() => setShow((s) => ({ ...s, current: !s.current }))}
                />
              }
              onChange={(e) => {
                setCurrent(e.target.value);
                if (pwErrors.current) setPwErrors((p) => ({ ...p, current: undefined }));
              }}
            />
            <AuthField
              id="pw-new"
              label="گذرواژه جدید"
              icon={Lock}
              type={show.next ? "text" : "password"}
              autoComplete="new-password"
              value={next}
              error={pwErrors.next}
              hint={<PasswordStrength value={next} />}
              trailing={
                <PasswordToggle shown={show.next} onToggle={() => setShow((s) => ({ ...s, next: !s.next }))} />
              }
              onChange={(e) => {
                setNext(e.target.value);
                if (pwErrors.next) setPwErrors((p) => ({ ...p, next: undefined }));
              }}
            />
            <AuthField
              id="pw-confirm"
              label="تکرار گذرواژه جدید"
              icon={ShieldCheck}
              type={show.confirm ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              error={pwErrors.confirm}
              trailing={
                <PasswordToggle
                  shown={show.confirm}
                  onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))}
                />
              }
              onChange={(e) => {
                setConfirm(e.target.value);
                if (pwErrors.confirm) setPwErrors((p) => ({ ...p, confirm: undefined }));
              }}
            />
            <div className="pt-1">
              <SubmitButton loading={savingPw}>تغییر گذرواژه</SubmitButton>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
