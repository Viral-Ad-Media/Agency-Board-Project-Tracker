import { NextResponse } from "next/server";
import {
  getAttachmentForDownloadInWorkspace,
  requireActiveWorkspaceMember,
} from "../../../../../lib/workspace-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const ctx = await requireActiveWorkspaceMember();
    const attachment = await getAttachmentForDownloadInWorkspace(ctx.workspace.id, id);

    if (!attachment) {
      return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
    }

    const asciiFallback = attachment.fileName
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/["\\]/g, "_");
    const encodedName = encodeURIComponent(attachment.fileName);

    return new NextResponse(new Uint8Array(attachment.data), {
      status: 200,
      headers: {
        "Content-Type": attachment.contentType || "application/octet-stream",
        "Content-Length": String(attachment.fileSize),
        "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unauthorized";
    const status = message === "Not authenticated." ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }
}
