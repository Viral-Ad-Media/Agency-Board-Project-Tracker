import { NextResponse } from "next/server";
import { publishWorkspaceEvent } from "../../../../lib/realtime";
import { MAX_ATTACHMENT_SIZE_BYTES } from "../../../../lib/tasks";
import {
  requireActiveWorkspaceMember,
  saveTaskAttachmentInWorkspace,
  type WorkspaceAccessContext,
} from "../../../../lib/workspace-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Allowance for multipart boundaries and part headers on top of the file itself.
const MAX_UPLOAD_REQUEST_BYTES = MAX_ATTACHMENT_SIZE_BYTES + 64 * 1024;

export async function POST(request: Request) {
  // Authenticate before touching the body: /api/* is not gated by proxy.ts, so
  // parsing first would let anonymous callers make the server buffer
  // arbitrarily large multipart payloads.
  let ctx: WorkspaceAccessContext;
  try {
    ctx = await requireActiveWorkspaceMember();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unauthorized";
    const status = message === "Not authenticated." ? 401 : 403;
    return NextResponse.json({ error: message }, { status });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_UPLOAD_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "File exceeds the 10 MB attachment limit." },
      { status: 413 },
    );
  }

  try {
    const formData = await request.formData();
    const workspaceIdValue = formData.get("workspaceId");
    const taskIdValue = formData.get("taskId");
    const fileValue = formData.get("file");

    const requestedWorkspaceId =
      typeof workspaceIdValue === "string" ? workspaceIdValue.trim() : "";
    if (requestedWorkspaceId && requestedWorkspaceId !== ctx.workspace.id) {
      return NextResponse.json(
        { error: "You do not have access to that workspace." },
        { status: 403 },
      );
    }

    const taskId = typeof taskIdValue === "string" ? taskIdValue.trim() : "";
    if (!taskId) {
      return NextResponse.json({ error: "Missing task ID." }, { status: 400 });
    }

    if (!(fileValue instanceof File)) {
      return NextResponse.json({ error: "Missing file upload." }, { status: 400 });
    }

    if (fileValue.size <= 0) {
      return NextResponse.json({ error: "That file is empty." }, { status: 400 });
    }

    if (fileValue.size > MAX_ATTACHMENT_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 10 MB attachment limit." },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await fileValue.arrayBuffer());

    const attachment = await saveTaskAttachmentInWorkspace(
      ctx.workspace.id,
      ctx.user.id,
      taskId,
      fileValue.name,
      fileValue.type || "application/octet-stream",
      buffer,
    );

    publishWorkspaceEvent(ctx.workspace.id);
    return NextResponse.json(attachment, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
