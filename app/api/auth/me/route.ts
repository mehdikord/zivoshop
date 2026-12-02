import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setUserAuthCookie, signUserToken, verifyUserToken } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  try {
    const payload = await verifyUserToken();
    if (!payload) {
      return NextResponse.json(
        { success: false, message: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: payload.id,
          name: payload.name,
          mobile: payload.mobile,
          email: payload.email,
        },
      },
    });
  } catch (error) {
    console.error("Me error:", error);
    return NextResponse.json(
      { success: false, message: "خطای سرور" },
      { status: 500 }
    );
  }
}

/** Update the signed-in customer's name / email and refresh the session token. */
export async function PATCH(request: NextRequest) {
  try {
    const payload = await verifyUserToken();
    if (!payload) {
      return NextResponse.json(
        { success: false, message: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const email = rawEmail || null;

    if (name.length < 2 || name.length > 255) {
      return NextResponse.json(
        { success: false, message: "نام باید بین ۲ تا ۲۵۵ کاراکتر باشد", field: "name" },
        { status: 400 }
      );
    }
    if (email && (!EMAIL_RE.test(email) || email.length > 255)) {
      return NextResponse.json(
        { success: false, message: "ایمیل معتبر نیست", field: "email" },
        { status: 400 }
      );
    }

    const userId = BigInt(payload.id);
    if (email) {
      const taken = await prisma.user.findFirst({
        where: { email, NOT: { id: userId } },
        select: { id: true },
      });
      if (taken) {
        return NextResponse.json(
          { success: false, message: "این ایمیل قبلاً ثبت شده است", field: "email" },
          { status: 409 }
        );
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { name, email },
      select: { id: true, name: true, mobile: true, email: true },
    });

    const token = await signUserToken({
      id: user.id.toString(),
      name: user.name,
      mobile: user.mobile,
      email: user.email,
      role: "customer",
    });
    await setUserAuthCookie(token);

    return NextResponse.json({
      success: true,
      message: "اطلاعات حساب به‌روزرسانی شد",
      data: {
        user: {
          id: user.id.toString(),
          name: user.name,
          mobile: user.mobile,
          email: user.email,
        },
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { success: false, message: "خطای سرور" },
      { status: 500 }
    );
  }
}
