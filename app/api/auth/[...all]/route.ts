import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { getAuth } from "../../../../lib/auth";
import { isDatabaseConfigured } from "../../../../lib/db";

export const dynamic = "force-dynamic";

async function dispatch(method: "GET" | "POST", request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet. Set DATABASE_URL and BETTER_AUTH_SECRET." },
      { status: 503 },
    );
  }

  const handlers = toNextJsHandler(getAuth());
  return handlers[method](request);
}

export function GET(request: Request) {
  return dispatch("GET", request);
}

export function POST(request: Request) {
  return dispatch("POST", request);
}
