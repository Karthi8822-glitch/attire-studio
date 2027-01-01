"use client";

import React from "react";
import Link from "next/link";
import { Bell, CheckCheck, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/utils";

export default function NotificationsPage() {
  const { ready, state, markNotificationRead, markAllNotificationsRead } = useStudio();
  const unread = state.notifications.filter((n) => !n.is_read).length;

  return (
    <AppShell
      title="Notifications"
      subtitle="Studio alerts, laundry reminders, seasonal nudges, and community activity."
      actions={
        unread > 0 ? (
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all read ({unread})
          </Button>
        ) : undefined
      }
    >
      {state.notifications.length === 0 ? (
        <div className="editorial-card p-12 text-center">
          <Bell className="mx-auto h-7 w-7 text-[#83887D]" />
          <p className="mt-3 font-serif text-2xl text-[#252A24]">You&apos;re all caught up</p>
        </div>
      ) : (
        <div className="divide-y divide-[#EAE6DC] rounded-2xl border border-[#DDD9CE] bg-[#FFFDF9]">
          {state.notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                !n.is_read ? "bg-[#E9ECE2]/55" : ""
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-[#252A24]">{n.title}</p>
                  <Badge variant={!n.is_read ? "sage" : "outline"} className="text-[10px]">
                    {n.category}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#666C61]">{n.body}</p>
                <p className="mt-1 text-[10px] text-[#8D9288]" suppressHydrationWarning>
                  {ready ? formatShortDate(n.created_at) : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.is_read && (
                  <Button size="sm" variant="ghost" onClick={() => markNotificationRead(n.id)}>
                    Mark read
                  </Button>
                )}
                <Button size="sm" variant="outline" asChild>
                  <Link href={n.href} onClick={() => markNotificationRead(n.id)}>
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
