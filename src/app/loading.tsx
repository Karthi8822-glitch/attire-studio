import React from "react";
import { BrandLogo } from "@/components/brand-logo";

export default function Loading() {
  return (
    <main
      className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8F5EF] px-6 text-[#252A24]"
      aria-busy="true"
      aria-label="Loading WAREROOM"
    >
      <BrandLogo variant="symbol" className="h-10 w-auto animate-pulse" priority />
      <p className="mt-4 text-[11px] font-medium tracking-[0.22em] text-[#666C61] uppercase">
        WAREROOM
      </p>
    </main>
  );
}
