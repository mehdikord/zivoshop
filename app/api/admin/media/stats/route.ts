import { NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/auth";
import { getMediaStats } from "@/lib/media-admin";

export const runtime = "nodejs";

export async function GET() {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ success: true, data: await getMediaStats() });
}
