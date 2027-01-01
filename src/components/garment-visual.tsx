"use client";

import { GARMENT_COLORS } from "@/lib/constants";
import type { Garment, GarmentCategory } from "@/lib/types";
import { cn, safeImageSrc } from "@/lib/utils";

const SILHOUETTES: Record<GarmentCategory, string> = {
  Top: "M55 34 L79 22 Q100 40 121 22 L145 34 L173 64 L149 88 L137 78 L137 174 L63 174 L63 78 L51 88 L27 64 Z",
  Bottom: "M62 24 H138 L150 178 H111 L100 84 L89 178 H50 Z",
  Shoes: "M34 102 Q58 112 72 78 L100 94 Q120 126 156 131 Q178 134 176 152 H29 Q21 132 34 102 Z",
  Outerwear: "M58 32 L84 22 L100 50 L116 22 L142 32 L172 110 L147 120 L137 74 L141 176 H59 L63 74 L53 120 L28 110 Z",
  Accessory: "M52 78 H148 L160 168 H40 Z M76 78 V62 Q76 28 100 28 Q124 28 124 62 V78",
  Dress: "M76 26 L88 30 L100 44 L112 30 L124 26 L136 68 L120 82 L154 176 H46 L80 82 L64 68 Z",
  Ethnic: "M68 28 H87 Q100 49 113 28 H132 L155 78 L136 88 L130 68 L145 178 H55 L70 68 L64 88 L45 78 Z",
  Activewear: "M56 36 L82 26 Q100 42 118 26 L144 36 L166 76 L144 88 L134 72 L134 166 H66 L66 72 L56 88 L34 76 Z",
};

export function GarmentSvg({
  category,
  color,
  className,
}: {
  category: GarmentCategory;
  color: string;
  className?: string;
}) {
  const fill = GARMENT_COLORS[color] || GARMENT_COLORS.Other;
  const isLight = ["White", "Ivory", "Sand", "Beige"].includes(color);
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={cn("h-full w-full p-4", className)}
    >
      <path
        d={SILHOUETTES[category] || SILHOUETTES.Top}
        fill={fill}
        stroke={isLight ? "#8C8A7E" : "#374B3B"}
        strokeOpacity={isLight ? 0.55 : 0.25}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {category === "Ethnic" && (
        <path
          d="M100 44 V112 M86 58 H114"
          stroke="#C5A25D"
          strokeOpacity="0.65"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
      {category === "Outerwear" && (
        <path
          d="M100 50 V174"
          stroke="#252A24"
          strokeOpacity="0.22"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

export function GarmentVisual({
  garment,
  className,
  imgClassName,
}: {
  garment: Pick<Garment, "name" | "category" | "color" | "image_url" | "bg_removed">;
  className?: string;
  imgClassName?: string;
}) {
  const src = safeImageSrc(garment.image_url);
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-xl bg-[#F0ECE2]",
        garment.bg_removed && "canvas-checker",
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={garment.name}
          className={cn("h-full w-full object-contain p-1", imgClassName)}
          loading="lazy"
        />
      ) : (
        <GarmentSvg category={garment.category} color={garment.color} />
      )}
    </div>
  );
}
