import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { serializeMedia } from "@/lib/media-serialize";
import { dispatchMediaProcessing, isMediaWorkerBusy } from "@/lib/media-processing";

export const runtime = "nodejs";

/**
 * Lightweight polling endpoint: returns the current state of the given media
 * ids so the UI can swap "optimizing…" placeholders for the final WebP.
 * Also wakes the worker if jobs are waiting but nothing is running
 * (e.g. after a server restart).
 */
export async function GET(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const raw = toEnglishDigits(new URL(request.url).searchParams.get("ids") ?? "");
  const ids = Array.from(new Set(raw.split(",").map((s) => s.trim()).filter((s) => /^\d+$/.test(s))))
    .slice(0, 200)
    .map((s) => BigInt(s));

  const [rows, waiting] = await Promise.all([
    ids.length
      ? prisma.media.findMany({
          where: { id: { in: ids } },
          include: { folder: { select: { id: true, name: true } } },
        })
      : Promise.resolve([]),
    prisma.media.count({ where: { status: { in: ["pending", "processing"] } } }),
  ]);

  if (waiting > 0 && !isMediaWorkerBusy()) dispatchMediaProcessing();

  const found = new Set(rows.map((r) => r.id.toString()));
  return NextResponse.json({
    success: true,
    data: rows.map(serializeMedia),
    missing: ids.map((id) => id.toString()).filter((id) => !found.has(id)),
    queue: { waiting },
  });
}
