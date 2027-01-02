"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8F5EF] px-6 py-16 text-center text-[#252A24]">
      <BrandLogo variant="symbol" className="h-12 w-auto" />
      <h1 className="mt-6 font-serif text-4xl font-medium">Something interrupted this view.</h1>
      <p className="mt-2 max-w-md text-sm text-[#666C61]">
        Your wardrobe data remains safe. Try refreshing this page or return to the WAREROOM dashboard.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
