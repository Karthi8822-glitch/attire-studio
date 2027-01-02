import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8F5EF] px-6 py-16 text-center text-[#252A24]">
      <BrandLogo variant="symbol" className="h-12 w-auto" />
      <p className="mt-6 text-xs font-medium tracking-[0.2em] text-[#666C61] uppercase">
        404 · Page not found
      </p>
      <h1 className="mt-2 font-serif text-4xl font-medium sm:text-5xl">
        This hanger is empty.
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#666C61]">
        The page you are looking for has moved or no longer exists inside WAREROOM.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/dashboard">Open Dashboard</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </main>
  );
}
