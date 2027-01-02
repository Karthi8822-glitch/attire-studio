"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, CheckCircle2, CloudSun } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { GarmentVisual } from "@/components/garment-visual";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buildIcsFile, dateKey, downloadTextFile } from "@/lib/utils";

export default function PlannerPage() {
  const {
    state,
    scheduleOutfit,
    unscheduleOutfit,
    updatePlanStatus,
    logWear,
    refreshWeather,
    weatherBusy,
    toast,
  } = useStudio();

  const [view, setView] = useState<"week" | "month">("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);

  const weekDates = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [weekOffset]);

  const monthMeta = useMemo(() => {
    const base = new Date();
    base.setDate(1);
    base.setMonth(base.getMonth() + monthOffset);
    const year = base.getFullYear();
    const month = base.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7;
    const label = base.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    return { year, month, daysInMonth, leadingBlanks, label };
  }, [monthOffset]);

  function exportCalendar() {
    const events = state.planned_outfits
      .map((p) => {
        const o = state.outfits.find((x) => x.id === p.outfit_id);
        if (!o) return null;
        return {
          title: `Outfit: ${o.name}`,
          date: p.planned_date,
          description: `${o.occasion} · ${o.garment_ids
            .map((id) => state.garments.find((g) => g.id === id)?.name)
            .filter(Boolean)
            .join(", ")}`,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (!events.length) {
      toast("Schedule at least one outfit before exporting an .ics file.", "info");
      return;
    }
    downloadTextFile("wareroom-planner.ics", buildIcsFile(events), "text/calendar");
    toast("Exported calendar file (.ics).", "success");
  }

  const forecastMap = new Map(
    (state.weather?.daily || []).map((d) => [d.date, d])
  );

  return (
    <AppShell
      title="Outfit planner"
      subtitle="Plan weekly or monthly looks, overlay live Open-Meteo forecasts, and export .ics schedules anytime."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => refreshWeather()} disabled={weatherBusy}>
            <CloudSun className="h-4 w-4" />
            {weatherBusy ? "Checking…" : "Forecast"}
          </Button>
          <Button variant="outline" size="sm" onClick={exportCalendar}>
            <Download className="h-4 w-4" />
            Export .ics
          </Button>
        </>
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#DDD9CE] bg-[#FFFDF9] p-1">
          <button
            type="button"
            onClick={() => setView("week")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer ${
              view === "week" ? "bg-[#374B3B] text-[#FFFDF9]" : "text-[#51574D]"
            }`}
          >
            Weekly
          </button>
          <button
            type="button"
            onClick={() => setView("month")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer ${
              view === "month" ? "bg-[#374B3B] text-[#FFFDF9]" : "text-[#51574D]"
            }`}
          >
            Monthly
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => (view === "week" ? setWeekOffset((v) => v - 1) : setMonthOffset((v) => v - 1))}
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setWeekOffset(0);
              setMonthOffset(0);
            }}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => (view === "week" ? setWeekOffset((v) => v + 1) : setMonthOffset((v) => v + 1))}
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {view === "week" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {weekDates.map((d) => {
            const key = dateKey(d);
            const isToday = key === dateKey();
            const plan = state.planned_outfits.find((p) => p.planned_date === key);
            const outfit = plan ? state.outfits.find((o) => o.id === plan.outfit_id) : null;
            const forecast = forecastMap.get(key);
            const firstGarment = outfit
              ? state.garments.find((g) => g.id === outfit.garment_ids[0])
              : null;

            return (
              <div
                key={key}
                className={`editorial-card flex flex-col p-3 ${isToday ? "border-[#374B3B] ring-1 ring-[#374B3B]/30" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#666C61]">
                      {d.toLocaleDateString(undefined, { weekday: "short" })}
                    </p>
                    <p className="font-serif text-2xl font-medium text-[#252A24]">{d.getDate()}</p>
                  </div>
                  {forecast && (
                    <Badge variant="outline" className="text-[10px]">
                      {forecast.temp_max}°/{forecast.temp_min}°
                    </Badge>
                  )}
                </div>

                <select
                  value={plan?.outfit_id || ""}
                  onChange={async (e) => {
                    if (e.target.value) {
                      await scheduleOutfit(key, e.target.value, "all_day");
                    } else {
                      await unscheduleOutfit(key, "all_day");
                    }
                  }}
                  aria-label={`Outfit for ${key}`}
                  className="editorial-input mt-3 px-2 py-1.5 text-xs"
                >
                  <option value="">No outfit</option>
                  {state.outfits.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>

                {firstGarment && (
                  <div className="mt-3 flex-1">
                    <GarmentVisual garment={firstGarment} className="h-28 w-full" />
                    <p className="mt-1.5 truncate text-[11px] font-medium text-[#252A24]">
                      {outfit?.name}
                    </p>
                  </div>
                )}

                {plan && outfit && (
                  <Button
                    size="sm"
                    variant={plan.status === "worn" ? "accent" : "outline"}
                    className="mt-3 w-full text-[11px]"
                    disabled={plan.status === "worn"}
                    onClick={async () => {
                      await updatePlanStatus(plan.id, "worn");
                      await logWear(outfit.id, outfit.garment_ids, outfit.occasion, key);
                      toast("Marked worn & updated wear counts.", "success");
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {plan.status === "worn" ? "Worn" : "Mark worn"}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="editorial-card p-4 sm:p-5">
          <h2 className="mb-4 font-serif text-3xl font-medium text-[#252A24]">{monthMeta.label}</h2>
          <div className="overflow-x-auto -mx-2 px-2">
          <div className="min-w-[520px]">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-[11px] font-medium text-[#666C61]">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <div key={day} className="py-1">{day}</div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: monthMeta.leadingBlanks }).map((_, i) => (
              <div key={`b-${i}`} className="h-20 rounded-lg bg-[#F3EFE6]/40" />
            ))}
            {Array.from({ length: monthMeta.daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const d = new Date(monthMeta.year, monthMeta.month, dayNum);
              const key = dateKey(d);
              const plan = state.planned_outfits.find((p) => p.planned_date === key);
              const worn = state.wear_logs.some((l) => l.worn_date === key);
              const outfit = plan ? state.outfits.find((o) => o.id === plan.outfit_id) : null;
              return (
                <div
                  key={key}
                  className={`flex h-20 flex-col rounded-lg border p-2 text-left text-xs ${
                    key === dateKey()
                      ? "border-[#374B3B] bg-[#E7ECE0]/60"
                      : "border-[#E6E2D8] bg-[#FFFDF9]"
                  }`}
                >
                  <span className="font-medium text-[#252A24]">{dayNum}</span>
                  {outfit && (
                    <span className="mt-1 truncate rounded bg-[#DFEBC3] px-1.5 py-0.5 text-[10px] text-[#252A24]">
                      {outfit.name}
                    </span>
                  )}
                  {worn && !outfit && (
                    <span className="mt-1 inline-block w-fit rounded bg-[#EDDBCB] px-1.5 py-0.5 text-[10px]">
                      Logged
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          </div>
          </div>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-[#DDD9CE] bg-[#FFFDF9] p-4 text-xs text-[#666C61]">
        Optional Google Calendar sync requires explicit OAuth consent and server credentials
        (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`). Until connected, use the one-click
        <strong className="font-medium text-[#252A24]"> Export .ics</strong> file for Apple Calendar, Google Calendar, or Outlook.
      </div>
    </AppShell>
  );
}
