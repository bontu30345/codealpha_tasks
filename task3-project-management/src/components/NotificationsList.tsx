"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRightLeft, Bell, CalendarDays, MessageSquare, UserPlus } from "lucide-react";
import { api } from "@/lib/client-api";
import { relativeTime } from "@/lib/relative-time";
import { useSharedSocket } from "./SocketProvider";
import { useToast } from "./Toast";

type Item = { id: string; type: string; message: string; projectId: string; taskId: string | null; createdAt: string; readAt: string | null };
type Page = { items: Item[]; unreadCount: number; nextCursor: string | null };

const ICONS: Record<string, typeof Bell> = {
  TASK_ASSIGNED: UserPlus,
  TASK_REASSIGNED: UserPlus,
  ADDED_TO_PROJECT: UserPlus,
  TASK_DUE_CHANGED: CalendarDays,
  COMMENT_ADDED: MessageSquare,
  CARD_MOVED: ArrowRightLeft,
};

/** Tells the bell in the header to refresh its red number. */
function announceChange() {
  window.dispatchEvent(new Event("notifications:changed"));
}

export default function NotificationsList() {
  const router = useRouter();
  const toast = useToast();
  const { notificationEvent } = useSharedSocket();
  const [items, setItems] = useState<Item[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (after?: string) => {
    try {
      const page = await api<Page>(`/api/notifications?limit=20${after ? `&cursor=${encodeURIComponent(after)}` : ""}`);
      setItems((current) => (after ? [...current, ...page.items] : page.items));
      setUnreadCount(page.unreadCount);
      setCursor(page.nextCursor);
    } catch (err) {
      toast({ message: err instanceof Error ? err.message : "Couldn't load notifications", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Load on first visit, and again when a new notification arrives live.
  useEffect(() => { void load(); }, [load, notificationEvent]);

  async function markRead(body: { all: true } | { ids: string[] }) {
    try {
      await api("/api/notifications/read", { method: "PATCH", body: JSON.stringify(body) });
      const readAt = new Date().toISOString();
      const isTarget = (item: Item) => "all" in body || body.ids.includes(item.id);
      setItems((current) => current.map((item) => (isTarget(item) ? { ...item, readAt: item.readAt ?? readAt } : item)));
      setUnreadCount((count) => ("all" in body ? 0 : Math.max(0, count - body.ids.length)));
      announceChange();
    } catch (err) {
      toast({ message: err instanceof Error ? err.message : "Couldn't mark as read", type: "error" });
    }
  }

  async function open(item: Item) {
    if (!item.readAt) await markRead({ ids: [item.id] });
    router.push(`/projects/${item.projectId}/board${item.taskId ? `?task=${item.taskId}` : ""}`);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold text-white">Notifications</h1>
        <button type="button" onClick={() => void markRead({ all: true })} disabled={unreadCount === 0} className="min-h-11 rounded-xl border border-[#34405f] px-5 font-head text-sm font-bold text-white hover:border-mint disabled:opacity-40">Mark all read</button>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-slate-400">No notifications yet.</p>
      ) : (
        <ul className="grid gap-3">
          {items.map((item) => {
            const Icon = ICONS[item.type] ?? Bell;
            return (
              <li key={item.id}>
                <button type="button" onClick={() => void open(item)} className={`flex w-full items-start gap-4 rounded-2xl border border-[#242d44] bg-[#161d2e] px-5 py-4 text-left hover:border-[#34405f] ${item.readAt ? "opacity-80" : ""}`}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2a3553] text-mint"><Icon size={17} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold text-white">{item.message}</span>
                    <time className="mt-1 block text-sm text-slate-400" title={new Date(item.createdAt).toLocaleString()}>{relativeTime(item.createdAt)}</time>
                  </span>
                  <span role="img" aria-label={item.readAt ? "Read" : "Unread"} className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${item.readAt ? "border border-[#34405f]" : "bg-mint"}`} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {cursor && <button type="button" onClick={() => void load(cursor)} className="mt-5 min-h-11 rounded-xl border border-[#34405f] px-5 text-sm text-white hover:border-mint">Load older notifications</button>}
    </>
  );
}
