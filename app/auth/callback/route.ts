import { NextResponse } from "next/server";
import { sanitizeNextPath } from "../../../lib/security";
import { createClient } from "../../../lib/supabase/server";
import { bootstrapWorkspace, getCurrentWorkspace } from "../../../lib/workspace";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = sanitizeNextPath(searchParams.get("next"), "/");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const loginUrl = new URL("/login", origin);
      loginUrl.searchParams.set("error", "Verification link expired or invalid. Please sign in.");
      return NextResponse.redirect(loginUrl);
    }

    // When a newly registered user confirms their email (and isn't accepting a team
    // invite), automatically bootstrap their workspace using the metadata saved at sign-up.
    if (!safeNext.startsWith("/invite/")) {
      try {
        const existing = await getCurrentWorkspace(supabase);
        if (!existing) {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            const metaName =
              typeof user.user_metadata?.workspace_name === "string"
                ? user.user_metadata.workspace_name.trim()
                : "";
            await bootstrapWorkspace(supabase, metaName || "My Agency");
          }
        }
      } catch (bootstrapError) {
        console.error("Workspace bootstrap in auth callback failed:", bootstrapError);
      }
    }
  }

  return NextResponse.redirect(new URL(safeNext, origin));
}
