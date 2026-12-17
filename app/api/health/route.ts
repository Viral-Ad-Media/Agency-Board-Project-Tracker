import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Deliberately avoids querying Neon Postgres on every Render health probe so
// serverless Neon computes can scale to zero during idle periods.
export function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}
