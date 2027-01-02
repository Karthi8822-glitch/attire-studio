"use client";

import React, { useEffect, useState } from "react";
import { Download, Smartphone, Laptop, CheckCircle2, Share, PlusSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type PlatformKind = "ios" | "ipados" | "android" | "macos-safari" | "desktop" | "other";

function detectPlatform(): PlatformKind {
  if (typeof window === "undefined") return "other";
  const ua = window.navigator.userAgent || "";
  const isTouchMac = /Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  if (/iPad/i.test(ua) || isTouchMac) return "ipados";
  if (/iPhone|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/i.test(ua);
  if (/Macintosh/i.test(ua) && isSafari) return "macos-safari";
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return "desktop";
  return "other";
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia?.("(display-mode: standalone)").matches;
  const iosStandalone = Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
  return displayStandalone || iosStandalone;
}

export function useInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<PlatformKind>("other");

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isRunningStandalone());

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function triggerInstall() {
    if (!installEvent) return false;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === "accepted") {
      setInstalled(true);
      setInstallEvent(null);
      return true;
    }
    return false;
  }

  return { installEvent, canPrompt: Boolean(installEvent), installed, platform, triggerInstall };
}

export function InstallAppCard({ compact = false }: { compact?: boolean }) {
  const { canPrompt, installed, platform, triggerInstall } = useInstallPrompt();

  if (installed) {
    return (
      <div className={compact ? "rounded-xl bg-[#E7ECE0] p-3 text-xs text-[#374B3B]" : "editorial-card p-6"}>
        <div className="flex items-center gap-3">
          <BrandLogo variant="icon" className={compact ? "h-8 w-8" : "h-10 w-10"} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-medium text-[#252A24]">
              <CheckCircle2 className="h-4 w-4 text-[#374B3B]" />
              {BRAND.name} is installed
            </p>
            <p className="text-xs text-[#666C61]">Running as a standalone app on this device.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? "rounded-xl border border-[#DDD9CE] bg-[#F8F5EF] p-3.5" : "editorial-card p-6"}>
      <div className="flex items-center gap-3">
        <BrandLogo variant="icon" className={compact ? "h-9 w-9" : "h-11 w-11"} />
        <div className="min-w-0">
          <h2 className={compact ? "text-sm font-semibold text-[#252A24]" : "font-serif text-2xl font-medium text-[#252A24]"}>
            Install {BRAND.name}
          </h2>
          <p className="text-xs text-[#666C61]">{BRAND.tagline}</p>
        </div>
      </div>

      {!compact && (
        <p className="mt-3 text-xs leading-relaxed text-[#666C61]">
          Add {BRAND.titleCase} to your home screen or dock for a faster standalone experience. Shared service-worker
          caches never store private API responses or clothing photos.
        </p>
      )}

      {canPrompt && (
        <Button className="mt-4 w-full" size={compact ? "sm" : "default"} onClick={() => triggerInstall()}>
          <Download className="h-4 w-4" />
          Install {BRAND.name} app
        </Button>
      )}

      <div className="mt-4 space-y-2.5 text-xs text-[#4C5348]">
        {(platform === "ios" || platform === "ipados") && (
          <div className="flex items-start gap-2 rounded-lg bg-[#F3EFE6] p-2.5">
            <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
            <p>
              <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> →{" "}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>
        )}
        {platform === "macos-safari" && (
          <div className="flex items-start gap-2 rounded-lg bg-[#F3EFE6] p-2.5">
            <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
            <p>
              <strong>macOS Safari:</strong> Open <strong>File → Add to Dock</strong>.
            </p>
          </div>
        )}
        {!canPrompt && platform === "android" && (
          <div className="flex items-start gap-2 rounded-lg bg-[#F3EFE6] p-2.5">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
            <p>
              <strong>Android:</strong> Open browser menu (⋮) → <strong>Install app</strong> or{" "}
              <strong>Add to Home screen</strong>.
            </p>
          </div>
        )}
        {!canPrompt && platform === "desktop" && (
          <div className="flex items-start gap-2 rounded-lg bg-[#F3EFE6] p-2.5">
            <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-[#374B3B]" />
            <p>
              <strong>Chrome / Edge:</strong> Click the install icon in the address bar, or open menu →{" "}
              <strong>Install {BRAND.name}</strong>.
            </p>
          </div>
        )}
        {!compact && (
          <div className="space-y-2 pt-1 text-[11px] text-[#666C61]">
            <p className="flex items-start gap-2">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#374B3B]" />
              <span>
                <strong>Mobile:</strong> iPhone/iPad: Safari → Share → Add to Home Screen. Android: Chrome menu → Install app.
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Laptop className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#374B3B]" />
              <span>
                <strong>Desktop:</strong> macOS Safari: File → Add to Dock. Windows/macOS/Linux Chrome or Edge: Address-bar install icon.
              </span>
            </p>
            <p className="text-[11px] text-[#7A8075]">
              If your device keeps an older icon after a rebrand, remove the shortcut and install {BRAND.name} fresh from this URL.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
