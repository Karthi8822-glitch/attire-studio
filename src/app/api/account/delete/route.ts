import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase is not configured on this server." }, { status: 503 });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Authentication unavailable." }, { status: 503 });

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "Server-side account deletion requires SUPABASE_SERVICE_ROLE_KEY in environment variables.",
      },
      { status: 503 }
    );
  }

  try {
    // 1. Delete user's private storage objects
    const { data: files } = await admin.storage.from("wardrobe-images").list(user.id, { limit: 1000 });
    if (files && files.length > 0) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await admin.storage.from("wardrobe-images").remove(paths);
    }

    // 2. Delete auth user (cascades all user-owned database rows)
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Account deletion failed." }, { status: 500 });
  }
}
