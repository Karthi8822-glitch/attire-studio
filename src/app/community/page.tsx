"use client";

import React, { useState } from "react";
import { Users, Heart, MessageCircle, Flag, Plus, ShieldCheck, Share2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useStudio } from "@/components/providers/studio-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { GARMENT_COLORS } from "@/lib/constants";

export default function CommunityPage() {
  const {
    state,
    updateProfile,
    createCommunityGroup,
    joinCommunityGroup,
    shareOutfitToCommunity,
    toggleLikeSharedOutfit,
    voteSharedOutfit,
    commentSharedOutfit,
    reportSharedOutfit,
    toast,
  } = useStudio();

  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const [postOpen, setPostOpen] = useState(false);
  const [selectedOutfitId, setSelectedOutfitId] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [postCaption, setPostCaption] = useState("");
  const [visibility, setVisibility] = useState<"public_community" | "private_group">("private_group");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsText, setPollOptionsText] = useState("Wear as is, Swap footwear");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!groupName.trim()) return;
    const grp = await createCommunityGroup(groupName.trim(), groupDesc.trim());
    setGroupName("");
    setGroupDesc("");
    setGroupOpen(false);
    toast(`Created group "${grp.name}" (invite: ${grp.invite_code}).`, "success");
  }

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    const outfit = state.outfits.find((o) => o.id === selectedOutfitId) || state.outfits[0];
    if (!outfit) {
      toast("Save an outfit first before sharing.", "error");
      return;
    }
    const pollOpts = pollQuestion.trim()
      ? pollOptionsText.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4)
      : [];
    await shareOutfitToCommunity({
      outfit,
      title: postTitle.trim() || outfit.name,
      caption: postCaption.trim(),
      visibility,
      group_id: visibility === "private_group" ? state.community_groups[0]?.id || null : null,
      poll_question: pollQuestion.trim() || null,
      poll_options: pollOpts,
    });
    setPostOpen(false);
    setPostTitle("");
    setPostCaption("");
    setPollQuestion("");
    toast("Outfit summary shared.", "success");
  }

  return (
    <AppShell
      title="Fashion community"
      subtitle="Optional styling circles, friend polls, and feedback. Your wardrobe and personal photos always remain private."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => setGroupOpen(true)}>
            <Users className="h-4 w-4" />
            New circle
          </Button>
          <Button size="sm" onClick={() => setPostOpen(true)}>
            <Share2 className="h-4 w-4" />
            Share look
          </Button>
        </>
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDD9CE] bg-[#E9ECE2] p-4 text-xs text-[#374B3B]">
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          Privacy default: Wardrobes & photos are never exposed. Shared posts contain text garment summaries only.
        </span>
        <label className="flex items-center gap-2 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={state.profile.community_opt_in}
            onChange={(e) => updateProfile({ community_opt_in: e.target.checked })}
            className="accent-[#374B3B]"
          />
          Opt into community sharing
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="editorial-card p-5">
            <h2 className="font-serif text-2xl font-medium">Private friend circles</h2>
            <p className="mt-1 text-xs text-[#666C61]">Invite close friends for wedding edits or daily outfit votes.</p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inviteCode.trim()) return;
                const ok = await joinCommunityGroup(inviteCode);
                if (ok) {
                  setInviteCode("");
                  toast("Joined group.", "success");
                }
              }}
              className="mt-4 flex gap-2"
            >
              <input
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Invite code"
                className="editorial-input"
              />
              <Button type="submit" size="sm" variant="outline">Join</Button>
            </form>

            <div className="mt-4 space-y-2.5">
              {state.community_groups.length === 0 ? (
                <p className="text-xs text-[#7A8075]">No friend circles created yet.</p>
              ) : (
                state.community_groups.map((g) => (
                  <div key={g.id} className="rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-3 text-xs">
                    <p className="font-medium text-[#252A24]">{g.name}</p>
                    {g.description && <p className="mt-0.5 text-[#666C61]">{g.description}</p>}
                    <p className="mt-1.5 text-[11px] text-[#374B3B]">
                      Invite code: <code className="rounded bg-[#DFEBC3] px-1.5 py-0.5">{g.invite_code}</code>
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-8">
          {state.shared_outfits.length === 0 ? (
            <div className="editorial-card p-12 text-center">
              <Users className="mx-auto h-8 w-8 text-[#83887D]" />
              <p className="mt-3 font-serif text-2xl text-[#252A24]">No shared outfits yet</p>
              <p className="mt-1 text-sm text-[#666C61]">
                Save an outfit and share a text summary here to ask friends to vote on pairings.
              </p>
              <Button className="mt-4" size="sm" onClick={() => setPostOpen(true)}>
                <Plus className="h-4 w-4" />
                Share your first look
              </Button>
            </div>
          ) : (
            state.shared_outfits.map((post) => {
              const totalVotes = post.poll_votes.reduce((a, b) => a + b, 0);
              return (
                <article key={post.id} className="editorial-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#666C61]">
                        {post.author_label} · {post.occasion} · {post.culture}
                      </p>
                      <h3 className="mt-0.5 font-serif text-2xl font-medium text-[#252A24]">{post.title}</h3>
                    </div>
                    <Badge variant={post.visibility === "private_group" ? "sage" : "outline"}>
                      {post.visibility === "private_group" ? "Private circle" : "Community"}
                    </Badge>
                  </div>

                  {post.caption && <p className="mt-2 text-sm text-[#4C5348]">{post.caption}</p>}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {post.garment_summary.map((gs, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE6DC] bg-[#F8F5EF] px-3 py-1 text-xs"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-[#252A24]/15"
                          style={{ backgroundColor: GARMENT_COLORS[gs.color] || "#999" }}
                        />
                        {gs.name}
                      </span>
                    ))}
                  </div>

                  {post.poll_question && post.poll_options.length > 0 && (
                    <div className="mt-4 rounded-xl border border-[#EAE6DC] bg-[#F8F5EF] p-3.5">
                      <p className="mb-2 text-xs font-medium text-[#252A24]">{post.poll_question}</p>
                      <div className="space-y-1.5">
                        {post.poll_options.map((opt, idx) => {
                          const votes = post.poll_votes[idx] || 0;
                          const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => voteSharedOutfit(post.id, idx)}
                              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer ${
                                post.my_vote === idx
                                  ? "border-[#374B3B] bg-[#DFEBC3]"
                                  : "border-[#DDD9CE] bg-[#FFFDF9]"
                              }`}
                            >
                              <span>{opt}</span>
                              <span className="text-[#666C61]">{votes} ({pct}%)</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex items-center gap-4 border-t border-[#EAE6DC] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleLikeSharedOutfit(post.id)}
                      className="inline-flex items-center gap-1.5 text-[#51574D] hover:text-[#9B3F36] cursor-pointer"
                    >
                      <Heart className={`h-4 w-4 ${post.liked_by_me ? "fill-[#9B3F36] text-[#9B3F36]" : ""}`} />
                      {post.likes}
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-[#51574D]">
                      <MessageCircle className="h-4 w-4" />
                      {post.comments.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => reportSharedOutfit(post.id, "Inappropriate content")}
                      className="ml-auto inline-flex items-center gap-1 text-[#7A8075] hover:text-[#9B3F36] cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-[#EAE6DC] pt-3">
                      {post.comments.map((c) => (
                        <p key={c.id} className="text-xs text-[#4C5348]">
                          <strong className="font-medium text-[#252A24]">{c.author_label}:</strong> {c.body}
                        </p>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const text = commentDrafts[post.id] || "";
                      if (!text.trim()) return;
                      await commentSharedOutfit(post.id, text);
                      setCommentDrafts((d) => ({ ...d, [post.id]: "" }));
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      value={commentDrafts[post.id] || ""}
                      onChange={(e) => setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))}
                      placeholder="Add constructive styling feedback…"
                      className="editorial-input py-1.5 text-xs"
                    />
                    <Button type="submit" size="sm" variant="outline">Post</Button>
                  </form>
                </article>
              );
            })
          )}
        </div>
      </div>

      <Modal open={groupOpen} onOpenChange={setGroupOpen} title="Create private circle">
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <input required value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g. Cousin Wedding Styling" className="editorial-input" />
          <textarea rows={2} value={groupDesc} onChange={(e) => setGroupDesc(e.target.value)} placeholder="Short description…" className="editorial-input" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGroupOpen(false)}>Cancel</Button>
            <Button type="submit">Create circle</Button>
          </div>
        </form>
      </Modal>

      <Modal open={postOpen} onOpenChange={setPostOpen} title="Share outfit summary">
        <form onSubmit={handleShare} className="space-y-3.5">
          {state.outfits.length === 0 ? (
            <p className="text-xs text-[#666C61]">Save an outfit from the Stylist or Studio first to share it.</p>
          ) : (
            <>
              <select
                value={selectedOutfitId || state.outfits[0]?.id}
                onChange={(e) => setSelectedOutfitId(e.target.value)}
                className="editorial-input"
              >
                {state.outfits.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <input value={postTitle} onChange={(e) => setPostTitle(e.target.value)} placeholder="Post title" className="editorial-input" />
              <textarea rows={2} value={postCaption} onChange={(e) => setPostCaption(e.target.value)} placeholder="Ask friends for feedback…" className="editorial-input" />
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as "public_community" | "private_group")} className="editorial-input">
                <option value="private_group">Private friend circle</option>
                <option value="public_community">Community feed</option>
              </select>
              <input value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Optional poll question" className="editorial-input" />
              {pollQuestion && (
                <input value={pollOptionsText} onChange={(e) => setPollOptionsText(e.target.value)} placeholder="Comma-separated options" className="editorial-input" />
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setPostOpen(false)}>Cancel</Button>
                <Button type="submit">Share summary</Button>
              </div>
            </>
          )}
        </form>
      </Modal>
    </AppShell>
  );
}
