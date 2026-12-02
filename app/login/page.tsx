import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "ورود | زیوو",
  description: "ورود به حساب کاربری زیوو",
};

export default function LoginPage() {
  return (
    <AuthLayout
      mode="login"
      title="ورود به حساب"
      subtitle="با شماره موبایل و گذرواژه‌تان وارد شوید تا خریدتان را ادامه دهید."
      footerText="حساب کاربری ندارید؟"
      footerLink={{ href: "/register", label: "ثبت‌نام کنید" }}
    >
      <LoginForm />
    </AuthLayout>
  );
}
