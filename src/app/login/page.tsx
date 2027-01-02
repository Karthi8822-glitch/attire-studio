"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";

export default function LoginPage() {
  const router = useRouter();
  const { capabilities, toast } = useStudio();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  async function handlePasswordReset() {
    setError("");
    setResetMessage("");
    if (!email.trim()) {
      setError("Enter your email address above first to receive a password reset link.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase auth is not configured in this environment.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
      });
      if (err) throw err;
      setResetMessage("Password reset link sent. Check your email inbox.");
      toast("Password reset email requested.", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase auth is not configured in this environment yet. You can continue immediately in Local Workspace mode.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
      toast(`Welcome back to ${BRAND.name}.`, "success");
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[100dvh] grid-cols-1 bg-[#F8F5EF] lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="inline-flex items-center" aria-label={BRAND.name}>
            <BrandLogo variant="horizontal" tone="light" className="h-[22px] w-auto" priority />
          </Link>

          <div className="mt-8">
            <h1 className="font-serif text-4xl font-medium text-[#252A24]">Sign in</h1>
            <p className="mt-2 text-sm text-[#666C61]">
              Access your private digital wardrobe and synced outfit plans.
            </p>
          </div>

          {!capabilities.supabaseConfigured && (
            <div className="mt-5 rounded-xl border border-[#DDD9CE] bg-[#EDDBCB]/55 p-4 text-xs leading-relaxed text-[#4C4338]">
              <Badge variant="sand" className="mb-2">Local Mode Available</Badge>
              <p>
                Cloud authentication keys (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
                aren&apos;t connected yet. Use the local browser workspace to try every feature right now.
              </p>
              <Button variant="outline" size="sm" className="mt-3" asChild>
                <Link href="/dashboard">Continue in Local Workspace</Link>
              </Button>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#444A40]">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="editorial-input"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-[#444A40]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={busy}
                  className="text-xs font-medium text-[#374B3B] hover:underline cursor-pointer disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="editorial-input"
              />
            </div>

            {resetMessage && (
              <div className="rounded-lg border border-[#B7C9A2] bg-[#DFEBC3]/55 px-3.5 py-2.5 text-xs text-[#252A24]">
                {resetMessage}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-[#E4C2BE] bg-[#FBF2F1] px-3.5 py-2.5 text-xs text-[#9B3F36]">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#666C61]">
            New to {BRAND.name}?{" "}
            <Link href="/signup" className="font-medium text-[#374B3B] underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>

      <div className="hidden p-6 lg:block">
        <div className="relative h-full overflow-hidden rounded-[22px] border border-[#DDD9CE]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-editorial.jpg"
            alt="WAREROOM wardrobe edit"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
