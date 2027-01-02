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
import { evaluatePasswordStrength } from "@/lib/password-policy";

export default function SignupPage() {
  const router = useRouter();
  const { capabilities, toast } = useStudio();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneMessage, setDoneMessage] = useState("");

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setDoneMessage("");
    const pwCheck = evaluatePasswordStrength(password);
    if (!pwCheck.valid) {
      setError(`Strengthen your password: ${pwCheck.issues.join(", ")}.`);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase auth is not configured yet. Start in Local Workspace mode and connect cloud sync later.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (err) throw err;
      setDoneMessage("Account created. Check your inbox to verify your email, or sign in to start onboarding.");
      toast("Account created successfully.", "success");
      setTimeout(() => router.push("/onboarding"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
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
            <h1 className="font-serif text-4xl font-medium text-[#252A24]">Create your studio</h1>
            <p className="mt-2 text-sm text-[#666C61]">
              Your garments, photos, and outfit plans stay strictly private to your account.
            </p>
          </div>

          {!capabilities.supabaseConfigured && (
            <div className="mt-5 rounded-xl border border-[#DDD9CE] bg-[#DFEBC3]/50 p-4 text-xs leading-relaxed text-[#2F3B2C]">
              <Badge variant="sage" className="mb-2">Instant Browser Studio</Badge>
              <p>
                Cloud registration activates as soon as Supabase keys are configured. Start onboarding
                locally right now with no credit card or signup wall.
              </p>
              <Button variant="outline" size="sm" className="mt-3" asChild>
                <Link href="/onboarding">Start local onboarding</Link>
              </Button>
            </div>
          )}

          <form onSubmit={handleSignup} className="mt-6 space-y-4">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-[#444A40]">
                Full name
              </label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Nair"
                className="editorial-input"
              />
            </div>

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
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#444A40]">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="10+ chars, upper, lower, number, symbol"
                className="editorial-input"
              />
              {password.length > 0 && (() => {
                const pw = evaluatePasswordStrength(password);
                return (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="grid flex-1 grid-cols-4 gap-1">
                        {[0, 1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className={`h-1 rounded-full ${
                              i < pw.score
                                ? pw.score >= 3
                                  ? "bg-[#374B3B]"
                                  : "bg-[#C5A25D]"
                                : "bg-[#E6E2D8]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-[#51574D]">{pw.label}</span>
                    </div>
                    {pw.issues.length > 0 && (
                      <p className="text-[10px] text-[#7A8075]">Missing: {pw.issues.join(", ")}</p>
                    )}
                  </div>
                );
              })()}
            </div>

            {error && (
              <div className="rounded-lg border border-[#E4C2BE] bg-[#FBF2F1] px-3.5 py-2.5 text-xs text-[#9B3F36]">
                {error}
              </div>
            )}
            {doneMessage && (
              <div className="rounded-lg border border-[#B7C9A2] bg-[#DFEBC3]/55 px-3.5 py-2.5 text-xs text-[#252A24]">
                {doneMessage}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#666C61]">
            Already have a studio?{" "}
            <Link href="/login" className="font-medium text-[#374B3B] underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <div className="hidden p-6 lg:block">
        <div className="relative h-full overflow-hidden rounded-[22px] border border-[#DDD9CE]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/flatlay-indian.jpg"
            alt="Modern Indian wardrobe flat-lay"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
