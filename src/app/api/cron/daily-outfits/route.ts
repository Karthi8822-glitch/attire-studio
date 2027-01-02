import { NextResponse, type NextRequest } from "next/server";
import * as webPush from "web-push";
import {
  buildDailyOutfitNotification,
  shouldSendDailyNotification,
  type NotificationPreferences,
} from "@/lib/notifications-engine";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isCronConfigured, isPushConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import type { CulturePreference, Garment, PlannedOutfit } from "@/lib/types";

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}

async function sendWebPushWithRetry(
  sub: { id: string; endpoint: string; p256dh: string; auth_secret: string },
  payload: string
): Promise<{ delivered: boolean; expired: boolean }> {
  const maxAttempts = 2;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      await webPush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth_secret,
          },
        },
        payload,
        { TTL: 3600 }
      );
      return { delivered: true, expired: false };
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        return { delivered: false, expired: true };
      }
      if (attempt < maxAttempts - 1 && (status === 429 || (status && status >= 500))) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      return { delivered: false, expired: false };
    }
  }
  return { delivered: false, expired: false };
}

async function handleCron(request: NextRequest) {
  if (!isCronConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        message: "CRON_SECRET is not configured. Daily automated server cron delivery is inactive.",
      },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  if (authHeader !== `Bearer ${process.env.CRON_SECRET!.trim()}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation." }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, message: "SUPABASE_SERVICE_ROLE_KEY required for scheduled fan-out." },
      { status: 503 }
    );
  }

  const pushReady = isPushConfigured();
  if (pushReady) {
    const subject =
      process.env.VAPID_SUBJECT?.trim() ||
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      "https://wareroom.vercel.app";
    webPush.setVapidDetails(
      subject,
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!.trim(),
      process.env.VAPID_PRIVATE_KEY!.trim()
    );
  }

  const now = new Date();
  let processed = 0;
  let generated = 0;
  let skipped = 0;
  let pushSent = 0;
  let pushFailed = 0;
  let expiredRemoved = 0;

  try {
    const { data: prefsRows, error } = await admin
      .from("notification_preferences")
      .select("*")
      .eq("enabled", true);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    for (const row of (prefsRows || []) as Array<Record<string, unknown>>) {
      processed++;
      const prefs: NotificationPreferences = {
        enabled: Boolean(row.enabled),
        reminder_time: String(row.reminder_time || "08:00"),
        timezone: String(row.timezone || "Asia/Kolkata"),
        preferred_days: Array.isArray(row.preferred_days)
          ? (row.preferred_days as number[])
          : [1, 2, 3, 4, 5],
        default_occasion: String(row.default_occasion || "Everyday"),
        use_weather: Boolean(row.use_weather),
        use_calendar_events: Boolean(row.use_calendar_events),
        push_enabled: Boolean(row.push_enabled),
        last_sent_key: row.last_sent_key ? String(row.last_sent_key) : null,
      };

      const check = shouldSendDailyNotification(prefs, now);
      if (!check.due) {
        skipped++;
        continue;
      }

      const userId = String(row.user_id);
      const [{ data: garmentsData }, { data: profileData }, { data: planData }] = await Promise.all([
        admin.from("garments").select("*").eq("user_id", userId),
        admin
          .from("profiles")
          .select("culture_preference,color_season")
          .eq("id", userId)
          .maybeSingle(),
        admin
          .from("planned_outfits")
          .select("*")
          .eq("user_id", userId)
          .eq("planned_date", check.dedupKey.split("@")[0])
          .limit(1),
      ]);

      const garments = (garmentsData || []) as unknown as Garment[];
      const plannedToday = (planData?.[0] || null) as unknown as PlannedOutfit | null;

      const notif = buildDailyOutfitNotification({
        garments,
        plannedToday: prefs.use_calendar_events ? plannedToday : null,
        culture: (profileData?.culture_preference as CulturePreference) || "Balanced",
        colorSeason: profileData?.color_season ? String(profileData.color_season) : null,
        occasion: prefs.default_occasion,
        dedupKey: check.dedupKey,
      });

      if (!notif) {
        skipped++;
        continue;
      }

      await admin.from("notifications").insert({
        user_id: userId,
        category: notif.category,
        title: notif.title,
        body: notif.body,
        href: notif.href,
        is_read: false,
      });

      // Deliver privacy-safe Web Push if configured and user opted into push
      if (pushReady && prefs.push_enabled) {
        const { data: subs } = await admin
          .from("push_subscriptions")
          .select("id,endpoint,p256dh,auth_secret")
          .eq("user_id", userId);

        const pushPayload = JSON.stringify({
          title: notif.title,
          body: "Your daily outfit edit is ready in WAREROOM.",
          href: notif.href,
        });

        for (const sub of (subs || []) as Array<{
          id: string;
          endpoint: string;
          p256dh: string;
          auth_secret: string;
        }>) {
          const result = await sendWebPushWithRetry(sub, pushPayload);
          if (result.delivered) {
            pushSent++;
          } else if (result.expired) {
            await admin.from("push_subscriptions").delete().eq("id", sub.id);
            expiredRemoved++;
          } else {
            pushFailed++;
          }
        }
      }

      await admin
        .from("notification_preferences")
        .update({ last_sent_key: check.dedupKey })
        .eq("user_id", userId);

      generated++;
    }

    return NextResponse.json({
      ok: true,
      ranAt: now.toISOString(),
      processed,
      generated,
      skipped,
      pushConfigured: pushReady,
      pushSent,
      pushFailed,
      expiredRemoved,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Cron execution failed." },
      { status: 500 }
    );
  }
}
