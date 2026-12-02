import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminToken } from "@/lib/auth";
import { toEnglishDigits } from "@/lib/utils";
import { serializeMedia } from "@/lib/media-serialize";
import { deleteMediaRecords, findMediaUsage } from "@/lib/media-admin";
import { logActivity, extractIp, extractUserAgent, ActivityActions } from "@/lib/activity-logger";

export const runtime = "nodejs";

function parseId(raw: string): bigint | null {
  const id = toEnglishDigits(raw);
  return /^\d+$/.test(id) ? BigInt(id) : null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const id = parseId((await params).id);
  const media = id
    ? await prisma.media.findUnique({
        where: { id },
        include: { folder: { select: { id: true, name: true } } },
      })
    : null;
  if (!media) {
    return NextResponse.json({ success: false, message: "فایل یافت نشد" }, { status: 404 });
  }

  const usage = await findMediaUsage(media);
  return NextResponse.json({ success: true, data: { ...serializeMedia(media), usage } });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const id = parseId((await params).id);
  const body = (await request.json()) as {
    originalName?: string;
    alt?: string | null;
    folderId?: string | null;
  };

  const media = id ? await prisma.media.findUnique({ where: { id } }) : null;
  if (!media) {
    return NextResponse.json({ success: false, message: "فایل یافت نشد" }, { status: 404 });
  }

  const data: { originalName?: string; alt?: string | null; folderId?: bigint | null } = {};

  if (body.originalName !== undefined) {
    const name = String(body.originalName ?? "").trim();
    if (!name) {
      return NextResponse.json({ success: false, message: "نام فایل الزامی است" }, { status: 400 });
    }
    data.originalName = name.slice(0, 255);
  }

  if (body.alt !== undefined) {
    data.alt = body.alt ? String(body.alt).trim().slice(0, 255) : null;
  }

  if (body.folderId !== undefined) {
    const folderIdRaw = toEnglishDigits(body.folderId ?? "");
    if (folderIdRaw === "null" || folderIdRaw === "") {
      data.folderId = null;
    } else if (/^\d+$/.test(folderIdRaw)) {
      const folder = await prisma.mediaFolder.findUnique({ where: { id: BigInt(folderIdRaw) } });
      if (!folder) {
        return NextResponse.json({ success: false, message: "پوشه یافت نشد" }, { status: 404 });
      }
      data.folderId = folder.id;
    } else {
      return NextResponse.json({ success: false, message: "پوشه نامعتبر است" }, { status: 400 });
    }
  }

  const updated = await prisma.media.update({
    where: { id: media.id },
    data,
    include: { folder: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ success: true, data: serializeMedia(updated) });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await verifyAdminToken();
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const id = parseId((await params).id);
  const media = id ? await prisma.media.findUnique({ where: { id } }) : null;
  if (!media) {
    return NextResponse.json({ success: false, message: "فایل یافت نشد" }, { status: 404 });
  }

  await deleteMediaRecords([media]);

  logActivity({
    userType: "admin",
    userId: admin.id,
    action: ActivityActions.MEDIA_DELETED,
    subjectType: "Media",
    subjectId: media.id,
    properties: { filename: media.filename },
    ipAddress: extractIp(request.headers),
    userAgent: extractUserAgent(request.headers),
  });

  return NextResponse.json({ success: true, data: null });
}
