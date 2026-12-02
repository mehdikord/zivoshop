import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/auth-layout";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "ثبت‌نام | زیوو",
  description: "ساخت حساب کاربری جدید در زیوو",
};

export default function RegisterPage() {
  return (
    <AuthLayout
      mode="register"
      title="ساخت حساب جدید"
      subtitle="در کمتر از یک دقیقه عضو زیوو شوید و از خرید راحت‌تر لذت ببرید."
      footerText="قبلاً ثبت‌نام کرده‌اید؟"
      footerLink={{ href: "/login", label: "ورود کنید" }}
    >
      <RegisterForm />
    </AuthLayout>
  );
}
