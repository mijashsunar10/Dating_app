import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { ConfigNotice } from "@/components/app-ui";
import type { MatchDetail } from "@/lib/types";
import ChatRoom, { type Message } from "./chat-room";

export const metadata: Metadata = { title: "Chat — Amora" };


export default function ChatPage({ params }: PageProps<"/chat/[id]">) {
  if (!supabaseConfigured) return <ConfigNotice />;
  return (
    <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-[2rem] bg-white/60" />}>
      <ChatLoader params={params} />
    </Suspense>
  );
}

async function ChatLoader({ params }: { params: PageProps<"/chat/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/chat/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: detail } = await supabase.rpc("match_detail", { p_match: id }).maybeSingle();
  if (!detail) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id, sender_id, body, created_at")
    .eq("match_id", id)
    .order("created_at", { ascending: true })
    .limit(300);

  return <ChatRoom me={user.id} detail={detail as MatchDetail} initial={(messages ?? []) as Message[]} />;
}
