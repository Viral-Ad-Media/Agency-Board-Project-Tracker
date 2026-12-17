import { NextResponse } from "next/server";
import { publishWorkspaceEvent } from "../../../../lib/realtime";
import { MAX_ATTACHMENT_SIZE_BYTES } from "../../../../lib/tasks";
import {
  requireActiveWorkspaceMember,
  saveTaskAttachmentInWorkspace,
} from "../../../../lib/workspace-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const workspaceIdValue = formData.get("workspaceId");
    const taskIdValue = formData.get("taskId");
    const fileValue = formData.get("file");

    const requestedWorkspaceId =
      typeof workspaceIdValue === "string" && workspaceIdValue.trim()
        ? workspaceIdValue.trim()
        : undefined;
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

    const ctx = await requireActiveWorkspaceMember(requestedWorkspaceId);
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
    const status = message === "Not authenticated." ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
