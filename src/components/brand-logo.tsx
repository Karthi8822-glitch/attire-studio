import React from "react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export type BrandLogoVariant =
  | "symbol"
  | "wordmark"
  | "horizontal"
  | "full"
  | "icon"
  | "icon-light";

export function BrandLogo({
  variant = "horizontal",
  tone = "light",
  className,
  alt = BRAND.name,
  priority = false,
}: {
  variant?: BrandLogoVariant;
  tone?: "light" | "dark";
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  let src: string = BRAND.assets.light;
  let width = 1114;
  let height = 104;
  let defaultSizeClass = "h-6 w-auto";

  switch (variant) {
    case "symbol":
      src = BRAND.assets.symbol;
      width = 290;
      height = 166;
      defaultSizeClass = "h-6 w-auto";
      break;
    case "wordmark":
      src = BRAND.assets.wordmark;
      width = 977;
      height = 101;
      defaultSizeClass = "h-5 w-auto";
      break;
    case "horizontal":
      src = tone === "dark" ? BRAND.assets.dark : BRAND.assets.light;
      width = 1114;
      height = 104;
      defaultSizeClass = "h-5 w-auto";
      break;
    case "full":
      src = BRAND.assets.full;
      width = 1020;
      height = 436;
      defaultSizeClass = "h-24 w-auto";
      break;
    case "icon":
      src = BRAND.assets.appIcon;
      width = 512;
      height = 512;
      defaultSizeClass = "h-9 w-9";
      break;
    case "icon-light":
      src = BRAND.assets.appIconLight;
      width = 512;
      height = 512;
      defaultSizeClass = "h-9 w-9";
      break;
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      draggable={false}
      className={cn(
        "select-none object-contain shrink-0",
        defaultSizeClass,
        className
      )}
    />
  );
}
