import { NextResponse } from "next/server";
import { isTryOnConfigured } from "@/lib/supabase/env";

export async function POST() {
  if (!isTryOnConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        mode: "local_composite",
        is_simulated: true,
        message:
          "No external AI virtual try-on provider is configured (TRYON_API_URL / TRYON_API_KEY missing). Use the local visualization board instead — all try-on previews are simulated and not physical fit guarantees.",
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      configured: true,
      mode: "configured_api",
      is_simulated: true,
      message:
        "External try-on provider detected. Wire your provider's exact payload schema in src/app/api/try-on/route.ts before enabling live rendering.",
    },
    { status: 501 }
  );
}
