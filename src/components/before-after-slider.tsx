"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = "Original",
  afterLabel = "Preview",
  className,
  checkerboard = false,
}: {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
  checkerboard?: boolean;
}) {
  const [pos, setPos] = useState(50);

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className={cn(
          "relative h-72 w-full overflow-hidden rounded-xl border border-[#DDD9CE] bg-[#F8F5EF] select-none",
          checkerboard && "canvas-checker"
        )}
      >
        {/* After (full) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterSrc}
          alt={afterLabel}
          className="absolute inset-0 h-full w-full object-contain"
        />

        {/* Before (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeSrc}
            alt={beforeLabel}
            className="h-full w-full object-contain bg-[#F8F5EF]"
          />
        </div>

        {/* Divider line */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#374B3B] shadow"
          style={{ left: `${pos}%` }}
        >
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#374B3B] bg-[#FFFDF9] px-1.5 py-0.5 text-[10px] font-semibold text-[#374B3B]">
            ⇄
          </span>
        </div>

        <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-[#252A24]/75 px-2 py-0.5 text-[10px] text-[#FFFDF9]">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-[#374B3B]/85 px-2 py-0.5 text-[10px] text-[#FFFDF9]">
          {afterLabel}
        </span>
      </div>

      <label className="flex items-center gap-3 text-[11px] text-[#666C61]">
        <span className="shrink-0">{beforeLabel}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare original and preview"
          className="w-full accent-[#374B3B]"
        />
        <span className="shrink-0">{afterLabel}</span>
      </label>
    </div>
  );
}
