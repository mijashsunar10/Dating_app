import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { dbConfigured } from "@/lib/db";
import { ConfigNotice } from "@/components/app-ui";
import type { MatchDetail } from "@/lib/types";
import ChatRoom, { type Message } from "./chat-room";

export const metadata: Metadata = { title: "Chat — Amora" };


export default function ChatPage({ params }: PageProps<"/chat/[id]">) {
  if (!dbConfigured) return <ConfigNotice />;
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

  const detail = await queryOne<MatchDetail>("select * from match_detail($1, $2)", [user.id, id]);
  if (!detail) notFound();

  // Last 300 messages, oldest first. match_detail above already checked this person is in the chat.
  const messages = await query<Message>(
    "select * from (select id::int as id, sender_id, body, created_at from messages where match_id = $1 order by id desc limit 300) m order by id",
    [id],
  );

  return <ChatRoom me={user.id} detail={detail} initial={messages} />;
}
