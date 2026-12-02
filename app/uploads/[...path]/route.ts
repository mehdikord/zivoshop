import { NextRequest, NextResponse } from "next/server";
import { stat } from "fs/promises";
import { createReadStream } from "fs";
import { Readable } from "stream";
import { mimeFromFilename, resolveStoragePath } from "@/lib/storage";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

/**
 * Raw uploads are replaced by an optimized WebP in the background. Anything
 * that still points at a raw URL is redirected to the current file.
 */
async function optimizedRedirect(segments: string[], request: NextRequest): Promise<NextResponse | null> {
  const [category, filename] = segments;
  if (segments.length !== 2 || category !== "media" || !filename) return null;
  try {
    const media = await prisma.media.findFirst({
      where: { sourceFilename: filename },
      select: { url: true },
    });
    if (!media || media.url === `/uploads/media/${filename}`) return null;
    return NextResponse.redirect(new URL(media.url, request.url), {
      status: 308,
      headers: { "Cache-Control": "public, max-age=86400" },
    });
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { path: segments } = await context.params;
  const filePath = resolveStoragePath(segments);

  if (!filePath) {
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const filename = segments[segments.length - 1] ?? "file";
    const contentType = mimeFromFilename(filename);
    const nodeStream = createReadStream(filePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return (await optimizedRedirect(segments, request)) ?? new NextResponse("Not Found", { status: 404 });
  }
}

/** HEAD for probes / CDNs without downloading the body */
export async function HEAD(request: NextRequest, context: RouteContext) {
  const { path: segments } = await context.params;
  const filePath = resolveStoragePath(segments);

  if (!filePath) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      return new NextResponse(null, { status: 404 });
    }

    const filename = segments[segments.length - 1] ?? "file";
    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Type": mimeFromFilename(filename),
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return (await optimizedRedirect(segments, request)) ?? new NextResponse(null, { status: 404 });
  }
}
