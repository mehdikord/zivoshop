import { NextRequest, NextResponse } from "next/server";
import { searchProductSuggestions } from "@/lib/storefront";

/**
 * Live search suggestions for the storefront header.
 * GET /api/search?q=…&limit=6 → { success, data: { items, total } }
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").slice(0, 100);
    const parsed = Number.parseInt(searchParams.get("limit") ?? "6", 10);
    const limit = Math.min(12, Math.max(1, Number.isFinite(parsed) ? parsed : 6));

    const data = await searchProductSuggestions(q, limit);

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "private, max-age=30" } }
    );
  } catch (error) {
    console.error("GET /api/search error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در جستجو" },
      { status: 500 }
    );
  }
}
