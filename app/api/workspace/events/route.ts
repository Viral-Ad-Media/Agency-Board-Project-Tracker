import { NextResponse } from "next/server";
import { subscribeWorkspaceEvents } from "../../../../lib/realtime";
import { requireActiveWorkspaceMember } from "../../../../lib/workspace-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HEARTBEAT_INTERVAL_MS = 25_000;

export async function GET(request: Request) {
  let workspaceId: string;
  try {
    const ctx = await requireActiveWorkspaceMember();
    workspaceId = ctx.workspace.id;
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          teardown();
        }
      };

      const unsubscribe = subscribeWorkspaceEvents(workspaceId, () => {
        send(`event: sync\ndata: ${Date.now()}\n\n`);
      });

      const heartbeat = setInterval(() => {
        send(": heartbeat\n\n");
      }, HEARTBEAT_INTERVAL_MS);

      const teardown = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        request.signal.removeEventListener("abort", teardown);
        try {
          controller.close();
        } catch {
          // Stream may already be closed by the client disconnecting.
        }
      };

      cleanup = teardown;
      request.signal.addEventListener("abort", teardown);

      send("retry: 3000\nevent: connected\ndata: ok\n\n");
    },
    cancel() {
      cleanup?.();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
