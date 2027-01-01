"use client";

import React, { useState } from "react";
import { Download, Upload, Trash2, ShieldCheck, LogOut } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { exportJsonDownload } from "@/lib/utils";

export default function PrivacyPage() {
  const {
    state,
    mode,
    authUser,
    updateProfile,
    removeSampleGarments,
    clearStylistHistory,
    importWorkspaceJson,
    resetLocalWorkspace,
    signOut,
    toast,
  } = useStudio();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleImport(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      await importWorkspaceJson(JSON.parse(text));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not import backup JSON.", "error");
    }
  }

  async function handleDeleteAccount() {
    if (confirmText !== "DELETE") return;
    setDeleting(true);
    try {
      if (mode === "supabase" && authUser) {
        const res = await fetch("/api/account/delete", { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Account deletion failed.");
        await signOut();
        toast("Cloud account and private images deleted.", "info");
      } else {
        resetLocalWorkspace();
      }
      setConfirmDeleteOpen(false);
      setConfirmText("");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Deletion error.", "error");
    } finally {
      setDeleting(false);
    }
  }

  const sampleCount = state.garments.filter((g) => g.is_sample || g.id.startsWith("sample-")).length;

  return (
    <AppShell
      title="Privacy & account"
      subtitle="Control AI metadata consent, download full backups, clear sample items, or delete your account permanently."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="editorial-card space-y-5 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#374B3B]" />
            <h2 className="font-serif text-2xl font-medium">Privacy & consent controls</h2>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-4 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={state.profile.ai_consent}
              onChange={(e) => updateProfile({ ai_consent: e.target.checked })}
              className="mt-0.5 accent-[#374B3B]"
            />
            <span>
              <strong className="block text-sm text-[#252A24]">AI styling metadata consent</strong>
              Allow garment metadata (names, colors, categories, occasions — never private photos) to be sent to the configured server-side AI endpoint when you ask the stylist.
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-4 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={state.profile.community_opt_in}
              onChange={(e) => updateProfile({ community_opt_in: e.target.checked })}
              className="mt-0.5 accent-[#374B3B]"
            />
            <span>
              <strong className="block text-sm text-[#252A24]">Community sharing opt-in</strong>
              Wardrobes remain strictly private unless you explicitly publish a text outfit summary.
            </span>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-4 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={state.profile.calendar_consent}
              onChange={(e) => updateProfile({ calendar_consent: e.target.checked })}
              className="mt-0.5 accent-[#374B3B]"
            />
            <span>
              <strong className="block text-sm text-[#252A24]">Calendar integration consent</strong>
              Only used if Google Calendar OAuth credentials are enabled on the deployment. Manual .ics exports require zero external permissions.
            </span>
          </label>
        </section>

        <section className="editorial-card space-y-4 p-6">
          <h2 className="font-serif text-2xl font-medium">Data & backups</h2>
          <p className="text-xs leading-relaxed text-[#666C61]">
            {mode === "supabase" && authUser
              ? `Signed in as ${authUser.email}. Data is isolated via PostgreSQL Row Level Security and private storage.`
              : "Operating in Local Workspace mode. Your garments live inside this browser's local storage — export backups regularly."}
          </p>

          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportJsonDownload("attire-studio-backup.json", state)}
            >
              <Download className="h-4 w-4" />
              Export JSON backup
            </Button>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DDD9CE] bg-[#FFFDF9] px-3 py-1.5 text-xs font-medium text-[#252A24] hover:bg-[#F0ECE2]">
              <Upload className="h-4 w-4" />
              Import JSON backup
              <input type="file" accept="application/json" className="hidden" onChange={(e) => handleImport(e.target.files?.[0])} />
            </label>
          </div>

          <div className="space-y-2 border-t border-[#EAE6DC] pt-4">
            {sampleCount > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#666C61]">Remove {sampleCount} starter sample garments</span>
                <Button size="sm" variant="outline" onClick={removeSampleGarments}>Remove samples</Button>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#666C61]">Clear AI stylist conversation history</span>
              <Button size="sm" variant="outline" onClick={clearStylistHistory}>Clear chat</Button>
            </div>
            {authUser && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#666C61]">Sign out of cloud session</span>
                <Button size="sm" variant="outline" onClick={signOut}>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E4C2BE] bg-[#FBF2F1] p-4">
            <p className="text-xs font-semibold text-[#9B3F36]">Danger zone</p>
            <p className="mt-1 text-xs text-[#6D3B35]">
              {mode === "supabase"
                ? "Permanently deletes your account, garments, outfits, plans, and private wardrobe images."
                : "Wipes all local browser workspace data and restores the clean starter state."}
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-3"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {mode === "supabase" ? "Delete account & images" : "Reset local workspace"}
            </Button>
          </div>
        </section>
      </div>

      <Modal
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={mode === "supabase" ? "Permanently delete account?" : "Reset local workspace?"}
        description="Type DELETE below to confirm. This action cannot be undone."
      >
        <div className="space-y-4">
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE"
            className="editorial-input"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={confirmText !== "DELETE" || deleting}
              onClick={handleDeleteAccount}
            >
              {deleting ? "Deleting…" : "Confirm deletion"}
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
