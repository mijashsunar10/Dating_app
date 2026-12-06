"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { newMessagesAction, sendMessageAction, unlockChatAction } from "@/lib/actions/app";
import { COIN_COST, FREE } from "@/lib/catalog";
import { Avatar, PremiumLink, Verified } from "@/components/app-ui";
import SafetyMenu from "@/components/safety-menu";
import type { MatchDetail } from "@/lib/types";

export type Message = { id: number; sender_id: string; body: string; created_at: string };

export default function ChatRoom({ me, detail, initial }: { me: string; detail: MatchDetail; initial: Message[] }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [sent, setSent] = useState(detail.my_sent);
  const [unlocked, setUnlocked] = useState(detail.unlocked);
  const [problem, setProblem] = useState<{ code: string; error: string } | null>(null);
  const [showSafety, setShowSafety] = useState(false);
  const [pending, start] = useTransition();
  const bottom = useRef<HTMLDivElement>(null);

  const limited = !detail.premium && !unlocked;
  const freeLeft = Math.max(0, FREE.messagesPerMatch - sent);
  const outOfFree = limited && freeLeft === 0;

  // New messages: ask the server every 3 seconds while the chat is open and visible.
  const lastId = useRef(initial.at(-1)?.id ?? 0);
  useEffect(() => {
    lastId.current = messages.at(-1)?.id ?? lastId.current;
  }, [messages]);
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.hidden) return;
      const r = await newMessagesAction(detail.match_id, lastId.current);
      if (stopped || !r.ok || r.data.length === 0) return;
      setMessages((list) => [...list, ...r.data.filter((m) => !list.some((x) => x.id === m.id))]);
    };
    const timer = setInterval(tick, 3000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [detail.match_id]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function send(form: FormData) {
    const body = String(form.get("body") ?? "").trim();
    if (!body) return;
    start(async () => {
      const r = await sendMessageAction(detail.match_id, body);
      if (!r.ok) return setProblem(r);
      setProblem(null);
      setSent((s) => s + 1);
      setMessages((list) => (list.some((x) => x.id === r.data) ? list : [...list, { id: r.data, sender_id: me, body, created_at: new Date().toISOString() }]));
    });
  }

  function unlock() {
    start(async () => {
      const r = await unlockChatAction(detail.match_id);
      if (!r.ok) return setProblem(r);
      setUnlocked(true);
      setProblem(null);
    });
  }

  const incomingRequest = detail.kind === "request" && !detail.requested_by_me;

  return (
    <div className="flex h-[calc(100vh-12rem)] min-h-[28rem] max-w-3xl flex-col overflow-hidden rounded-[2rem] bg-white/90 shadow-sm ring-1 ring-plum-900/5">
      <header className="flex items-center gap-3 border-b border-plum-900/5 px-5 py-4">
        <Link href="/chat" aria-label="Back to chats" className="rounded-full px-2 py-1 text-plum-600 hover:bg-plum-50">
          ←
        </Link>
        <Avatar path={detail.photos?.[0] ?? null} name={detail.name} size={44} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-plum-900">
            {detail.name}
            {detail.age ? `, ${detail.age}` : ""} {detail.verified && <Verified />}
          </p>
          <p className="text-xs text-plum-500">📍 {detail.city}</p>
        </div>
        <button type="button" onClick={() => setShowSafety((s) => !s)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-plum-700 ring-1 ring-plum-900/10" aria-expanded={showSafety}>
          ⋯ Safety
        </button>
      </header>

      {showSafety && (
        <div className="border-b border-plum-900/5 bg-cream/60 px-5 py-4">
          <SafetyMenu userId={detail.other_id} name={detail.name} onBlocked={() => router.push("/chat")} />
        </div>
      )}

      <div className="flex-1 space-y-2 overflow-y-auto px-5 py-5">
        {incomingRequest && (
          <p className="mx-auto mb-4 max-w-sm rounded-2xl bg-plum-50 px-4 py-3 text-center text-sm text-plum-700">
            {detail.name} sent you a message request. Reply to accept it, or use Safety to block.
          </p>
        )}
        {messages.length === 0 && (
          <p className="mt-10 text-center text-sm text-plum-500">You matched with {detail.name}. Say Namaste 👋</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <p
                className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] ${
                  mine ? "rounded-br-md bg-love text-white" : "rounded-bl-md bg-plum-50 text-plum-900"
                }`}
              >
                {m.body}
              </p>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <div className="border-t border-plum-900/5 px-5 py-4">
        {problem && <p className="mb-3 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">{problem.error}</p>}

        {outOfFree ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50/70 p-4">
            <p className="text-sm font-medium text-plum-800">
              {FREE.messagesPerMatch > 0
                ? `You've used your ${FREE.messagesPerMatch} free messages in this chat.`
                : "Chat is for paid members. Go Premium (eSewa or Khalti) or unlock this chat with coins."}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={unlock} disabled={pending} className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-plum-900 ring-1 ring-plum-900/10 disabled:opacity-60">
                Unlock · {COIN_COST.unlockChat} coins
              </button>
              <PremiumLink />
            </div>
          </div>
        ) : (
          <form action={send} className="flex items-end gap-2">
            <textarea
              name="body"
              rows={1}
              maxLength={1000}
              required
              placeholder="Write a message…"
              className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border-0 bg-cream px-4 py-3 text-[15px] text-plum-900 ring-1 ring-plum-900/10 focus:outline-none focus:ring-2 focus:ring-rose-400"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button type="submit" disabled={pending} className="h-12 rounded-full bg-love px-6 font-semibold text-white disabled:opacity-60">
              Send
            </button>
          </form>
        )}
        {limited && !outOfFree && (
          <p className="mt-2 text-xs text-plum-500">
            {freeLeft} free {freeLeft === 1 ? "message" : "messages"} left in this chat · Premium chats are unlimited
          </p>
        )}
      </div>
    </div>
  );
}
