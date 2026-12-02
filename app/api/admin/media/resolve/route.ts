import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/auth";
import { resolveCurrentMediaUrls } from "@/lib/media-processing";

export const runtime = "nodejs";

/** Map raw-upload URLs to their optimized replacements (if already processed). */
export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { urls?: unknown };
  const urls = Array.isArray(body.urls)
    ? body.urls.filter((u): u is string => typeof u === "string").slice(0, 500)
    : [];
  const map = await resolveCurrentMediaUrls(urls);
  return NextResponse.json({ success: true, data: Object.fromEntries(map) });
}
