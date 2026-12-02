import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { deleteMediaRecords, requeueMediaForOptimization } from "@/lib/media-admin";
import { dispatchMediaProcessing } from "@/lib/media-processing";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";

export const runtime = "nodejs";

type BulkBody = {
  action?: "delete" | "move" | "optimize";
  ids?: unknown;
  folderId?: string | null;
  /** optimize only: queue every legacy/failed image instead of `ids`. */
  scope?: "all-unoptimized";
};

export async function POST(request: NextRequest) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as BulkBody;
  const ids = (Array.isArray(body.ids) ? body.ids : [])
    .map((v) => toEnglishDigits(String(v)))
    .filter((v) => /^\d+$/.test(v))
    .slice(0, 1000)
    .map((v) => BigInt(v));

  const needsIds = !(body.action === "optimize" && body.scope === "all-unoptimized");
  if (needsIds && ids.length === 0) {
    return NextResponse.json({ success: false, message: "هیچ فایلی انتخاب نشده" }, { status: 400 });
  }

  switch (body.action) {
    case "delete": {
      const rows = await prisma.media.findMany({
        where: { id: { in: ids } },
        select: { id: true, filename: true, sourceFilename: true },
      });
      const count = await deleteMediaRecords(rows);
      logActivity({
        userType: "admin",
        userId: admin.id,
        action: ActivityActions.MEDIA_DELETED,
        subjectType: "Media",
        properties: { count, filenames: rows.map((r) => r.filename).slice(0, 50) },
        ipAddress: extractIp(request.headers),
        userAgent: extractUserAgent(request.headers),
      });
      return NextResponse.json({ success: true, data: { count } });
    }

    case "move": {
      const raw = toEnglishDigits(body.folderId ?? "");
      let folderId: bigint | null = null;
      if (/^\d+$/.test(raw)) {
        const folder = await prisma.mediaFolder.findUnique({ where: { id: BigInt(raw) } });
        if (!folder) {
          return NextResponse.json({ success: false, message: "پوشه یافت نشد" }, { status: 404 });
        }
        folderId = folder.id;
      }
      const { count } = await prisma.media.updateMany({ where: { id: { in: ids } }, data: { folderId } });
      return NextResponse.json({ success: true, data: { count } });
    }

    case "optimize": {
      const count = await requeueMediaForOptimization(
        body.scope === "all-unoptimized" ? "all-unoptimized" : ids
      );
      if (count > 0) after(() => dispatchMediaProcessing());
      return NextResponse.json({ success: true, data: { count } });
    }

    default:
      return NextResponse.json({ success: false, message: "عملیات نامعتبر است" }, { status: 400 });
  }
}
